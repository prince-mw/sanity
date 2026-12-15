import 'server-only'
import { unstable_cache } from 'next/cache'
import { getInsightsConfig } from './config'
import { getFollowupBase, type Enquiry } from './followup'
import { periods, type RangeKey } from './ranges'
import type { SlaStatus, EmailAttention } from './followupShared'

// Sales follow-up, phase 2: reply times from the CRM emails of each marketing enquiry (website form + info@).
// - Source: Zoho CRM "Get Emails of a Record" (GET /crm/v8/Leads/{id}/Emails) with a READ-ONLY token
//   (leads/deals/emails/coql/users READ) from the same Self Client as Zoho Analytics. Only the time, direction
//   (sent / received) and sender name of each email are kept; never the subject, addresses or body.
// - Emails of users whose mailboxes are synced to the CRM show up (sent and received). Once a lead is converted,
//   later emails usually sit on the contact / deal, so a converted lead's trail can stop early.
// - Stored in the PRIVATE Sanity doc secrets.insightsCrmEmails (one JSON field) so every server copy shares it.
//   The dashboard tops it up in small rounds (POST /api/internal-insights/crm-emails): new enquiries first, then
//   re-checks recent ones more often than old ones.
// Rules agreed with the marketing team (Dec 2026):
// - 23-hour first reply, counted Monday–Friday in India time (Saturday and Sunday don't count)
// - any Moving Walls person's email counts as the reply (Sales or Marketing)
// - when the customer writes back, the next reply from us is due within 23 hours too
// - Junk leads are left out of the reply-time figures

export const SLA_HOURS = 23
/** Enquiries from this date are checked (the marketing team's history start) */
export const EMAILS_SINCE = '2026-05-01'
const IST = 5.5 * 3600_000
const DAY = 86_400_000

const projectId = () => process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di'
const dataset = () => process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const STORE_ID = 'secrets.insightsCrmEmails'

/** One email: [time in seconds, 1 = sent by us / 0 = received, sender name for ours] */
type Ev = [number, 0 | 1, string]
/** leadId → [checked at (seconds), emails oldest first] */
type Store = Record<string, [number, Ev[]]>

/** Working hours between two times, skipping Saturdays and Sundays (India time) */
export function workHours(a: number, b: number): number {
  if (!(b > a)) return 0
  let t = a + IST
  const end = b + IST
  let total = 0
  while (t < end) {
    const dayStart = Math.floor(t / DAY) * DAY
    const next = Math.min(dayStart + DAY, end)
    const dow = new Date(dayStart).getUTCDay()
    if (dow !== 0 && dow !== 6) total += next - t
    t = next
  }
  return total / 3600_000
}

// ---------- store ----------

async function readStore(): Promise<{ store: Store; at: string | null }> {
  const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_TOKEN
  if (!token) return { store: {}, at: null }
  const query = encodeURIComponent(`*[_id == "${STORE_ID}"][0]{at, json}`)
  const res = await fetch(`https://${projectId()}.api.sanity.io/v2024-01-01/data/query/${dataset()}?query=${query}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const doc: { at?: string; json?: string } | null = (await res.json())?.result
  try {
    return { store: doc?.json ? JSON.parse(doc.json) : {}, at: doc?.at || null }
  } catch {
    return { store: {}, at: doc?.at || null }
  }
}

async function writeStore(store: Store): Promise<void> {
  const token = process.env.SANITY_API_TOKEN
  if (!token) throw new Error('No Sanity write token')
  const res = await fetch(`https://${projectId()}.api.sanity.io/v2024-01-01/data/mutate/${dataset()}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ mutations: [{ createOrReplace: { _id: STORE_ID, _type: 'insightsCrmEmails', at: new Date().toISOString(), json: JSON.stringify(store) } }] }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Sanity write ${res.status}`)
}

// ---------- Zoho CRM ----------

let access: { token: string; until: number } | null = null

async function crmToken(): Promise<string | null> {
  if (access && Date.now() < access.until) return access.token
  const c = await getInsightsConfig()
  if (!c.zohoCrmRefreshToken || !c.zohoAnalytics) return null
  const params = new URLSearchParams({ refresh_token: c.zohoCrmRefreshToken, client_id: c.zohoAnalytics.clientId, client_secret: c.zohoAnalytics.clientSecret, grant_type: 'refresh_token' })
  const json = await (await fetch(`https://accounts.zoho.com/oauth/v2/token?${params}`, { method: 'POST', cache: 'no-store' })).json()
  if (!json.access_token) throw new Error(`Zoho CRM token: ${json.error || 'no access token'}`)
  access = { token: json.access_token, until: Date.now() + ((json.expires_in || 3600) - 300) * 1000 }
  return access.token
}

/** CRM users: email → full name (some emails carry only the address as the sender name) */
const getCrmUsers = unstable_cache(
  async (): Promise<Record<string, string>> => {
    const token = await crmToken()
    if (!token) return {}
    const out: Record<string, string> = {}
    for (let page = 1; page <= 5; page++) {
      const res = await fetch(`https://www.zohoapis.com/crm/v8/users?type=AllUsers&per_page=200&page=${page}`, { headers: { Authorization: `Zoho-oauthtoken ${token}` }, cache: 'no-store' })
      if (!res.ok) break
      const json = await res.json()
      for (const u of json.users || []) if (u.email && u.full_name) out[String(u.email).toLowerCase()] = u.full_name
      if (!json.info?.more_records) break
    }
    return out
  },
  ['internal-insights-crm-users', 'u1'],
  { revalidate: 24 * 60 * 60 },
)

export const crmEmailsConfigured = async () => {
  const c = await getInsightsConfig()
  return !!(c.zohoCrmRefreshToken && c.zohoAnalytics)
}

interface CrmEmail { time?: string; sent?: boolean; message_id?: string; from?: { user_name?: string; email?: string } }

/** Every email on a lead (10 per page, up to 100), de-duplicated (the same email shows once per mailbox that has it) */
async function leadEmails(id: string, token: string): Promise<Ev[]> {
  const all: CrmEmail[] = []
  let index = ''
  for (let page = 0; page < 10; page++) {
    const res = await fetch(`https://www.zohoapis.com/crm/v8/Leads/${id}/Emails${index ? `?index=${index}` : ''}`, {
      headers: { Authorization: `Zoho-oauthtoken ${token}` },
      cache: 'no-store',
    })
    if (res.status === 204) break
    if (!res.ok) throw new Error(`CRM emails ${res.status}`)
    const text = await res.text()
    const json = text ? JSON.parse(text) : {}
    all.push(...(json.Emails || []))
    if (!json.info?.more_records || !json.info?.next_index) break
    index = json.info.next_index
  }
  const seen = new Set<string>()
  const out: Ev[] = []
  for (const e of all) {
    const t = Date.parse(e.time || '')
    if (!Number.isFinite(t)) continue
    const key = e.message_id || `${t}|${e.sent}|${e.from?.email}`
    if (seen.has(key)) continue
    seen.add(key)
    const ours = !!e.sent || /@movingwalls\.com$/i.test(e.from?.email || '')
    out.push([Math.round(t / 1000), ours ? 1 : 0, ours ? (e.from?.user_name || (e.from?.email || '').split('@')[0] || 'Moving Walls') : ''])
  }
  return out.sort((a, b) => a[0] - b[0])
}

/** How long before a checked enquiry is checked again: often while it's new, rarely once it's old */
function recheckAfter(ageDays: number): number {
  if (ageDays < 14) return 3600_000
  if (ageDays < 60) return 6 * 3600_000
  if (ageDays < 180) return 3 * DAY
  return 14 * DAY
}

export interface SyncResult { checked: number; failed: number; pending: number; total: number; at: string }

/** One round of checking enquiries' CRM emails, within a time budget; saves the store */
export async function syncCrmEmails(budgetMs = 18_000): Promise<SyncResult> {
  const started = Date.now()
  const token = await crmToken()
  if (!token) throw new Error('Zoho CRM is not connected')
  const [{ enquiries }, { store }] = await Promise.all([getFollowupBase(), readStore()])
  const list = enquiries.filter((e) => e.date >= EMAILS_SINCE)
  const now = Date.now()
  const due = (e: Enquiry) => {
    const s = store[e.id]
    return !s || now - s[0] * 1000 > recheckAfter((now - e.createdAt) / DAY)
  }
  // never checked first (newest first), then the longest since their last check
  const queue = list.filter(due).sort((a, b) => {
    const sa = store[a.id]?.[0] ?? -1
    const sb = store[b.id]?.[0] ?? -1
    return sa === -1 && sb === -1 ? b.createdAt - a.createdAt : sa - sb
  })

  let checked = 0
  let failed = 0
  const updates: Store = {}
  let i = 0
  const worker = async () => {
    while (i < queue.length && Date.now() - started < budgetMs) {
      const e = queue[i++]
      try {
        updates[e.id] = [Math.round(Date.now() / 1000), await leadEmails(e.id, token)]
        checked++
      } catch (err) {
        failed++
        if (failed >= 5) { console.error('[insights] CRM emails:', err); break }
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])

  if (checked) {
    // re-read just before saving so another server's round isn't lost
    const latest = (await readStore()).store
    await writeStore({ ...latest, ...updates })
  }
  const merged = { ...store, ...updates }
  return { checked, failed, pending: list.filter((e) => !merged[e.id]).length, total: list.length, at: new Date().toISOString() }
}

// ---------- reply times ----------

export interface EmailLead {
  id: string
  name: string
  company: string
  market: string
  source: string
  owner: string
  createdAt: number
  status: SlaStatus
  /** Working hours to our first reply (or waited so far, when no reply yet) */
  hours: number | null
  firstReplyAt: number | null
  repliedBy: string
  sent: number
  received: number
  lastEmailAt: number | null
  lastFromUs: boolean | null
  /** Customer replies we answered after more than 23 working hours */
  lateFollowups: number
  /** Customer's last email still unanswered: working hours waiting */
  waitingOnUs: number | null
  outcome: string
  attention: EmailAttention | null
}

export interface SlaTotals { measured: number; met: number; late: number; missed: number; waiting: number; medianHours: number | null; customerReplied: number; lateFollowups: number }
export interface SlaRow extends SlaTotals { name: string }
export interface SlaMonth extends SlaTotals { month: string }

export interface EmailSla {
  connected: boolean
  /** Enquiries since EMAILS_SINCE, and how many have had their emails read */
  total: number
  checked: number
  storeAt: string | null
  current: SlaTotals
  previous: SlaTotals
  byReplier: SlaRow[]
  byOwner: SlaRow[]
  byMarket: SlaRow[]
  months: SlaMonth[]
  leads: EmailLead[]
  attention: EmailLead[]
  since: string
}

const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function totals(list: EmailLead[]): SlaTotals {
  const m = list.filter((l) => l.status !== 'Not checked yet' && l.status !== 'Junk (not counted)')
  return {
    measured: m.length,
    met: m.filter((l) => l.status === 'Replied within 23h').length,
    late: m.filter((l) => l.status === 'Replied late').length,
    missed: m.filter((l) => l.status === 'No reply after 23h').length,
    waiting: m.filter((l) => l.status === 'Waiting, under 23h').length,
    medianHours: median(m.filter((l) => l.firstReplyAt !== null && l.hours !== null).map((l) => l.hours!)),
    customerReplied: m.filter((l) => l.received > 0).length,
    lateFollowups: m.reduce((n, l) => n + l.lateFollowups, 0),
  }
}

function outcomeOf(e: Enquiry): string {
  if (e.group === 'Became a deal') return e.dealStage ? `Deal · ${e.dealStage}${e.lossReason ? ` (${e.lossReason})` : ''}` : 'Deal'
  return e.status ? `Lead · ${e.status}` : 'Lead'
}

function analyse(e: Enquiry, entry: [number, Ev[]] | undefined, now: number, users: Record<string, string>): EmailLead {
  const base = {
    id: e.id, name: e.name, company: e.company, market: e.market, source: e.form || 'info@ email', owner: e.owner, createdAt: e.createdAt, outcome: outcomeOf(e),
  }
  const junk = e.status === 'Junk Lead'
  if (!entry || !Number.isFinite(e.createdAt)) {
    return { ...base, status: junk ? 'Junk (not counted)' : 'Not checked yet', hours: null, firstReplyAt: null, repliedBy: '', sent: 0, received: 0, lastEmailAt: null, lastFromUs: null, lateFollowups: 0, waitingOnUs: null, attention: null }
  }
  const evs = entry[1].map(([t, o, n]) => ({ t: t * 1000, ours: o === 1, n: personName(n, users) }))
  const created = e.createdAt
  // Our first reply: an email of ours from 3 days before the lead was created (info@ leads are often added to the CRM
  // after the reply) onwards, skipping anything in the first minute (automatic acknowledgements)
  const first = evs.find((x) => x.ours && x.t >= created - 3 * DAY && !(x.t > created && x.t - created < 60_000))
  const hours = first ? workHours(created, first.t) : workHours(created, now)
  const status: SlaStatus = junk ? 'Junk (not counted)'
    : first ? (hours <= SLA_HOURS ? 'Replied within 23h' : 'Replied late')
    : hours <= SLA_HOURS ? 'Waiting, under 23h' : 'No reply after 23h'

  // Customer replies: each time the customer writes after us, our next email is due within 23 working hours
  let lateFollowups = 0
  let waitingOnUs: number | null = null
  for (let k = 0; k < evs.length; k++) {
    const x = evs[k]
    if (x.ours || x.t < created - 3 * DAY) continue
    if (k > 0 && !evs[k - 1].ours) continue // only the first of several customer emails in a row
    const next = evs.slice(k + 1).find((y) => y.ours)
    if (next) { if (workHours(x.t, next.t) > SLA_HOURS) lateFollowups++ }
    else waitingOnUs = workHours(x.t, now)
  }
  const last = evs[evs.length - 1]
  const open = e.group !== 'Became a deal' && !e.group.startsWith('Closed')
  const ageDays = (now - created) / DAY
  const attention: EmailAttention | null =
    !open || ageDays > 60 ? null
    : status === 'No reply after 23h' ? 'No reply after 23 hours'
    : waitingOnUs !== null && waitingOnUs > SLA_HOURS ? 'Customer waiting for our reply'
    : null
  return {
    ...base, status, hours, firstReplyAt: first?.t ?? null, repliedBy: first?.n || '',
    sent: evs.filter((x) => x.ours).length, received: evs.filter((x) => !x.ours).length,
    lastEmailAt: last?.t ?? null, lastFromUs: last ? last.ours : null, lateFollowups, waitingOnUs, attention,
  }
}

/** Sender as a person's name: a bare email address becomes the CRM user's name (or the address' first part, capitalised) */
function personName(n: string, users: Record<string, string>): string {
  if (!n.includes('@')) return n
  const known = users[n.toLowerCase()]
  if (known) return known
  return n.split('@')[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
}

function groupBy(list: EmailLead[], key: (l: EmailLead) => string): SlaRow[] {
  const map = new Map<string, EmailLead[]>()
  for (const l of list) {
    const k = key(l)
    if (!k) continue
    map.set(k, [...(map.get(k) || []), l])
  }
  return [...map.entries()].map(([name, ls]) => ({ name, ...totals(ls) })).filter((r) => r.measured > 0).sort((a, b) => b.measured - a.measured)
}

export async function getEmailSla(range: RangeKey): Promise<EmailSla | null> {
  if (!(await crmEmailsConfigured())) return null
  const p = periods(range)
  const [{ enquiries }, { store, at }, users] = await Promise.all([getFollowupBase(), readStore(), getCrmUsers().catch(() => ({}))])
  const now = Date.now()
  const all = enquiries.filter((e) => e.date >= EMAILS_SINCE).map((e) => ({ e, l: analyse(e, store[e.id], now, users) }))
  const cur = all.filter(({ e }) => e.date >= p.start && e.date <= p.end).map((x) => x.l)
  const prev = all.filter(({ e }) => e.date >= p.prevStart && e.date <= p.prevEnd).map((x) => x.l)

  const months: SlaMonth[] = []
  const nowD = new Date()
  for (let k = 0; k < 12; k++) {
    const m = new Date(Date.UTC(nowD.getUTCFullYear(), nowD.getUTCMonth() - k, 1)).toISOString().slice(0, 7)
    if (m < EMAILS_SINCE.slice(0, 7)) break
    months.push({ month: m, ...totals(all.filter(({ e }) => e.date.startsWith(m)).map((x) => x.l)) })
  }

  const attention = all.map((x) => x.l).filter((l) => l.attention)
    .sort((a, b) => (a.attention === b.attention ? 0 : a.attention === 'No reply after 23 hours' ? -1 : 1) || b.createdAt - a.createdAt)

  return {
    connected: true,
    total: all.length,
    checked: all.filter(({ e }) => store[e.id]).length,
    storeAt: at,
    current: totals(cur),
    previous: totals(prev),
    byReplier: groupBy(cur, (l) => l.repliedBy),
    byOwner: groupBy(cur, (l) => l.owner),
    byMarket: groupBy(cur, (l) => l.market),
    months,
    leads: cur.sort((a, b) => b.createdAt - a.createdAt),
    attention,
    since: EMAILS_SINCE,
  }
}
