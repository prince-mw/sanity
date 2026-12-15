import 'server-only'
import { unstable_cache } from 'next/cache'
import { zohoTableRows } from './zoho'
import { getInsightsConfig } from './config'
import { periods, type RangeKey } from './ranges'
import { GROUP_ORDER, REASON_ORDER, type AttentionReason, type FollowupGroup } from './followupShared'
import { LEADS_TABLE, INBOUND_SOURCES, OUTBOUND_SOURCES, formOf, getLeadDeals, infoLeadIds, isoDate, CRM_TAG } from './leads'

// Leads & Deals tab, "Sales follow-up" section (phase 1 of the marketing team's Sales Follow-up & SLA request):
// what happened to each marketing enquiry after it reached the CRM — who owns it, whether it was handed over,
// its lead status, whether it became a deal, and which leads need attention — plus outbound leads by owner.
// Source: the same CRM_Direct_Leads table in Zoho Analytics as the rest of the tab.
// - Enquiries = inbound leads from a website form (first CRM tag names a form) or an info@ email (the team's sheet);
//   event/list uploads filed as "Website / Webform" are left out, as they aren't enquiries waiting for a reply.
// - Owner updated = the lead's owner is no longer the user that created it (website-form leads are created by the
//   Zoho Forms integration's user, info@ leads by the marketer who entered them). Sales often reply WITHOUT changing the
//   owner (checked on CRM timelines, Dec 2026), so this is CRM hygiene, not proof nobody followed up. Who replied and
//   when (the 23-hour SLA) is in the CRM timeline / emails and comes in phase 2 via the CRM API.
// - Lead Status is often left at "Pre-Qualified"/"New Lead" even after Sales has replied, so "no status update" means
//   the CRM wasn't updated, not necessarily that nobody replied.

const NOT_WORKED = ['New Lead', 'Pre-Qualified']
const CLOSED_STATUSES = ['Junk Lead', 'Not Qualified', 'Lost Lead']


const groupOf = (status: string, converted: boolean): FollowupGroup =>
  converted ? 'Became a deal'
    : CLOSED_STATUSES.includes(status) ? 'Closed (junk / not qualified / lost)'
    : status === 'Qualified' ? 'Qualified'
    : status === 'Contacted' ? 'Contacted'
    : 'No status update'

export interface Enquiry {
  id: string
  date: string
  /** Exact created time (ms) */
  createdAt: number
  name: string
  company: string
  market: string
  /** Website form name, or '' for an info@ email lead */
  form: string
  owner: string
  creator: string
  handedOver: boolean
  status: string
  group: FollowupGroup
  dealValue: number
  dealStage: string
  /** Closed Lost deals: the CRM's Reason For Loss */
  lossReason: string
}

/** "dd/MM/yyyy hh:mm AM" (Zoho Analytics shows times in Malaysia/Singapore time, UTC+8; checked against the CRM) → ms */
export function zohoTime(s: string): number {
  const m = (s || '').match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?)?/i)
  if (!m) return NaN
  let h = Number(m[4] || 0)
  if (m[7]) h = (h % 12) + (/p/i.test(m[7]) ? 12 : 0)
  return Date.parse(`${m[3]}-${m[2]}-${m[1]}T${String(h).padStart(2, '0')}:${m[5] || '00'}:${m[6] || '00'}+08:00`)
}

interface FollowupBase {
  enquiries: Enquiry[]
  /** The user that creates website-form leads (the Zoho Forms integration) */
  formUser: string
  /** Outbound leads per day and owner: [leads, contacted, qualified, became a deal, closed] */
  outbound: Record<string, Record<string, [number, number, number, number, number]>>
  since: string
}

/** Two calendar years back, enough for "this year vs last year" and the 12-month table */
const sinceDate = () => `${new Date().getUTCFullYear() - 2}-01-01`

export const getFollowupBase = unstable_cache(
  async (): Promise<FollowupBase> => {
    const since = sinceDate()
    const quote = (xs: string[]) => xs.map((s) => `'${s}'`).join(',')
    // Calls run one after another (Zoho rate-limits bursts)
    const inboundRows = await zohoTableRows(LEADS_TABLE, {
      criteria: `"Lead Source" in (${quote(INBOUND_SOURCES)}) and "Created Time" >= '${since}'`,
      columns: ['Id', 'Created Time', 'Tag', 'Operating Country', 'Country', 'Lead Owner', 'Lead Owner Name', 'Created By', 'Lead Status', 'Is Converted', 'Full Name', 'Company'],
    })
    const outboundRows = await zohoTableRows(LEADS_TABLE, {
      criteria: `"Lead Source" in (${quote(OUTBOUND_SOURCES)}) and "Created Time" >= '${since}'`,
      columns: ['Created Time', 'Lead Owner Name', 'Lead Status', 'Is Converted'],
    })
    const info = await infoLeadIds()
    const deals = await getLeadDeals()

    const userName = new Map<string, string>()
    for (const r of inboundRows) if (r['Lead Owner'] && r['Lead Owner Name']) userName.set(r['Lead Owner'], r['Lead Owner Name'])
    const dealByLead = new Map<string, { value: number; stage: string; loss: string }>()
    for (const d of deals) {
      if (!d.leadId) continue
      const cur = dealByLead.get(d.leadId)
      dealByLead.set(d.leadId, { value: (cur?.value || 0) + d.amount, stage: cur?.stage || d.stage, loss: cur?.loss || d.lossReason })
    }

    // The integration user = whoever created the most website-form leads
    const creators = new Map<string, number>()
    for (const r of inboundRows) if (formOf(r.Tag)) creators.set(r['Created By'], (creators.get(r['Created By']) || 0) + 1)
    const formUserId = [...creators.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ''

    const enquiries: Enquiry[] = []
    for (const r of inboundRows) {
      const form = formOf(r.Tag)
      if (!form && !info.ids.has(r.Id)) continue
      const date = isoDate(r['Created Time'])
      if (!date) continue
      const deal = dealByLead.get(r.Id)
      const converted = r['Is Converted'] === 'Yes' || !!deal
      enquiries.push({
        id: r.Id, date, createdAt: zohoTime(r['Created Time']), name: r['Full Name'] || '', company: r.Company || '', market: r['Operating Country'] || r.Country || 'Unknown', form,
        owner: r['Lead Owner Name'] || 'No owner', creator: userName.get(r['Created By']) || 'Another user',
        handedOver: !!r['Lead Owner'] && r['Lead Owner'] !== r['Created By'],
        status: r['Lead Status'] || '', group: groupOf(r['Lead Status'] || '', converted),
        dealValue: deal?.value || 0, dealStage: deal?.stage || '', lossReason: deal?.loss || '',
      })
    }

    const outbound: FollowupBase['outbound'] = {}
    for (const r of outboundRows) {
      const date = isoDate(r['Created Time'])
      if (!date) continue
      const owner = r['Lead Owner Name'] || 'No owner'
      const day = (outbound[date] ??= {})
      const t = (day[owner] ??= [0, 0, 0, 0, 0])
      const converted = r['Is Converted'] === 'Yes'
      const status = r['Lead Status'] || ''
      t[0]++
      if (converted) t[3]++
      else if (CLOSED_STATUSES.includes(status)) t[4]++
      else if (status === 'Qualified') t[2]++
      else if (status === 'Contacted') t[1]++
    }
    return { enquiries, formUser: userName.get(formUserId) || 'the website-form integration', outbound, since }
  },
  ['internal-insights-followup-base', 'f3'],
  { revalidate: 6 * 60 * 60, tags: ['internal-insights', CRM_TAG] },
)

export interface FollowupTotals { enquiries: number; handedOver: number; updated: number; deals: number; dealValue: number }
export interface OwnerRow { owner: string; enquiries: number; noUpdate: number; contacted: number; qualified: number; deals: number; dealValue: number; closed: number }
export interface OutboundOwnerRow { owner: string; leads: number; contacted: number; qualified: number; deals: number; closed: number }
export interface FollowupMonth { month: string; enquiries: number; handedOver: number; updated: number; deals: number; dealValue: number }

export interface AttentionRow { id: string; name: string; company: string; market: string; source: string; owner: string; status: string; date: string; ageDays: number; reason: AttentionReason }

export interface FollowupDashboard {
  generatedAt: string
  current: FollowupTotals
  previous: FollowupTotals
  groups: { group: FollowupGroup; current: number; previous: number }[]
  owners: OwnerRow[]
  months: FollowupMonth[]
  attention: AttentionRow[]
  attentionCounts: Record<AttentionReason, number>
  outboundOwners: OutboundOwnerRow[]
  outboundTotal: OutboundOwnerRow
  formUser: string
  /** Link prefix to a CRM lead record, or null when the CRM org isn't set */
  crmLeadUrl: string | null
}

const isUpdated = (e: Enquiry) => e.group !== 'No status update'

function totals(list: Enquiry[]): FollowupTotals {
  return {
    enquiries: list.length,
    handedOver: list.filter((e) => e.handedOver).length,
    updated: list.filter(isUpdated).length,
    deals: list.filter((e) => e.group === 'Became a deal').length,
    dealValue: list.reduce((n, e) => n + e.dealValue, 0),
  }
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

/** Draft rules (to confirm with the marketing team); open enquiries only, i.e. not a deal and not closed */
function reasonFor(e: Enquiry, ageDays: number): AttentionReason | null {
  if (e.group === 'Became a deal' || e.group.startsWith('Closed')) return null
  if (e.group === 'No status update' && ageDays >= 7 && ageDays <= 60) return e.handedOver ? 'No status update after 7 days' : 'Owner not updated in CRM'
  if ((e.group === 'Qualified' || e.group === 'Contacted') && ageDays >= 30 && ageDays <= 180) return 'Qualified or contacted, no deal after 30 days'
  if (!e.handedOver && ageDays >= 1 && ageDays <= 60) return 'Owner not updated in CRM'
  return null
}

async function build(range: RangeKey): Promise<FollowupDashboard> {
  const p = periods(range)
  const [base, config] = await Promise.all([getFollowupBase(), getInsightsConfig()])
  const today = new Date().toISOString().slice(0, 10)
  const cur = base.enquiries.filter((e) => e.date >= p.start && e.date <= p.end)
  const prev = base.enquiries.filter((e) => e.date >= p.prevStart && e.date <= p.prevEnd)

  const ownerMap = new Map<string, OwnerRow>()
  for (const e of cur) {
    const o = ownerMap.get(e.owner) || ownerMap.set(e.owner, { owner: e.owner, enquiries: 0, noUpdate: 0, contacted: 0, qualified: 0, deals: 0, dealValue: 0, closed: 0 }).get(e.owner)!
    o.enquiries++
    if (e.group === 'No status update') o.noUpdate++
    else if (e.group === 'Contacted') o.contacted++
    else if (e.group === 'Qualified') o.qualified++
    else if (e.group === 'Became a deal') { o.deals++; o.dealValue += e.dealValue }
    else o.closed++
  }

  const months: FollowupMonth[] = []
  const now = new Date()
  for (let i = 0; i < 12; i++) {
    const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7)
    const t = totals(base.enquiries.filter((e) => e.date.startsWith(m)))
    months.push({ month: m, ...t })
  }

  // Needs attention: right now, whatever the date buttons say
  const attention: AttentionRow[] = []
  for (const e of base.enquiries) {
    const ageDays = daysBetween(e.date, today)
    const reason = reasonFor(e, ageDays)
    if (!reason) continue
    attention.push({ id: e.id, name: e.name, company: e.company, market: e.market, source: e.form || 'info@ email', owner: e.owner, status: e.status || '–', date: e.date, ageDays, reason })
  }
  attention.sort((a, b) => REASON_ORDER.indexOf(a.reason) - REASON_ORDER.indexOf(b.reason) || b.ageDays - a.ageDays)
  const attentionCounts = Object.fromEntries(REASON_ORDER.map((r) => [r, attention.filter((a) => a.reason === r).length])) as Record<AttentionReason, number>

  const outMap = new Map<string, OutboundOwnerRow>()
  const outTotal: OutboundOwnerRow = { owner: 'All owners', leads: 0, contacted: 0, qualified: 0, deals: 0, closed: 0 }
  for (const [date, owners] of Object.entries(base.outbound)) {
    if (date < p.start || date > p.end) continue
    for (const [owner, t] of Object.entries(owners)) {
      const o = outMap.get(owner) || outMap.set(owner, { owner, leads: 0, contacted: 0, qualified: 0, deals: 0, closed: 0 }).get(owner)!
      for (const row of [o, outTotal]) { row.leads += t[0]; row.contacted += t[1]; row.qualified += t[2]; row.deals += t[3]; row.closed += t[4] }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    current: totals(cur),
    previous: totals(prev),
    groups: GROUP_ORDER.map((g) => ({ group: g, current: cur.filter((e) => e.group === g).length, previous: prev.filter((e) => e.group === g).length })),
    owners: [...ownerMap.values()].sort((a, b) => b.enquiries - a.enquiries || b.dealValue - a.dealValue),
    months,
    attention,
    attentionCounts,
    outboundOwners: [...outMap.values()].sort((a, b) => b.leads - a.leads),
    outboundTotal: outTotal,
    formUser: base.formUser,
    crmLeadUrl: config.zohoCrmOrg ? `https://crm.zoho.com/crm/${config.zohoCrmOrg}/tab/Leads/` : null,
  }
}

// Bump when the calculation changes so cached results are rebuilt
const CACHE_VERSION = 'fd3'

export const getFollowupDashboard = (range: RangeKey) =>
  unstable_cache(() => build(range), ['internal-insights-followup', CACHE_VERSION, range], { revalidate: 6 * 60 * 60, tags: ['internal-insights', CRM_TAG] })()
