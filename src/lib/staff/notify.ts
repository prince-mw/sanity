import 'server-only'
import { ownerForCountry, personByEmail } from './people'
import { countrySlugOf } from './leadsStore'

// Posts to Zoho Cliq #Website Leads through the channel's incoming webhook
// (Rif, 18 Dec 2026: the team hears about every proposal, mock-up and enquiry
// in Cliq, with the market lead @mentioned, and works it on the dashboard).
// Env: CLIQ_WEBHOOK_URL = https://cliq.zoho.com/api/v2/channelsbyname/<channel>/message?zapikey=<key>
// Without it nothing is posted and nothing fails. Test addresses
// (@movingwalls.com) post only when CLIQ_POST_TESTS=1, so staging checks stay quiet.

export const cliqConfigured = () => !!process.env.CLIQ_WEBHOOK_URL

/** "{@email}" is a real Cliq mention that notifies the person (zoho.com/cliq/help/restapi/v2/mentions). People we don't know stay a plain name. */
const mention = (email: string, name: string) => { const p = personByEmail(email); return p ? `{@${p.email}}` : `@${name}` }
/** Text typed by a visitor can never mention anyone ("{@all}" would ping the whole channel). */
const typed = (s?: string | null) => s?.replace(/\{(?=\s*@)/g, '(')

export async function postToCliq(text: string): Promise<void> {
  const url = process.env.CLIQ_WEBHOOK_URL
  if (!url) return
  const send = (t: string) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t, bot: { name: 'Website leads' } }) })
  let r = await send(text)
  // Cliq refuses the whole post when it can't mention someone; a lead must still be heard about, so send it with plain names.
  const plain = text.replace(/\{@([^}\s]+)\}/g, (_, e: string) => `@${personByEmail(e)?.name ?? e}`)
  if (r.status >= 400 && r.status < 500 && r.status !== 429 && plain !== text) r = await send(plain)
  if (!r.ok) throw new Error(`Cliq ${r.status}: ${(await r.text()).slice(0, 200)}`)
}

const quiet = (email?: string | null) => /@movingwalls\.com$/i.test(email ?? '') && process.env.CLIQ_POST_TESTS !== '1'
const line = (k: string, v?: string | null) => v ? `${k}: ${typed(v)}` : null
const WHAT: Record<string, string> = { mockup: 'ad mock-up', enquiry: 'enquiry', proposal: 'proposal sign-up' }
const TAB: Record<string, string> = { mockup: 'mockups', enquiry: 'enquiries', proposal: 'proposals' }

/** A new mock-up or enquiry from the website form. */
export async function notifyNewSubmission(s: { _id: string; purpose: string; name?: string; email?: string; company?: string; country?: string; businessType?: string; interest?: string; message?: string; siteName?: string; pageUrl?: string; dealId?: string | null }, origin: string) {
  if (!cliqConfigured() || quiet(s.email)) return
  const owner = ownerForCountry(countrySlugOf(s.country))
  const text = [
    `New website ${WHAT[s.purpose] ?? s.purpose} from ${typed(s.country) || 'an unknown country'} for ${mention(owner.email, owner.name)}`,
    '',
    line('Name', s.name), line('Company', s.company), line('Email', s.email), line('I am a', s.businessType), line('Interested in', s.interest),
    line('Site', s.siteName), line('Message', s.message?.slice(0, 600)), line('Page', s.pageUrl),
    '',
    s.dealId ? `It is a deal in the CRM: ${crmDeal(s.dealId)}` : null,
    `Open it on the dashboard: ${origin}/staff/${TAB[s.purpose] ?? 'enquiries'}?item=${encodeURIComponent(s._id)}`,
  ].filter(x => x !== null).join('\n')
  await postToCliq(text)
}

const crmDeal = (id: string) => `https://crm.zoho.com/crm/tab/Potentials/${id}`

/** The hourly check turned a lead into a deal: one from a Zoho form on another page, or one we could not read on the spot. */
export async function notifyDeal(s: { name?: string; email?: string; company?: string; country?: string; message?: string; intent: string; dealId: string; href: string | null }) {
  if (!cliqConfigured() || quiet(s.email)) return
  const owner = ownerForCountry(countrySlugOf(s.country))
  await postToCliq([
    `New deal from a website ${s.intent === 'list' ? 'media owner' : 'enquiry'} in ${typed(s.country) || 'an unknown country'} for ${mention(owner.email, owner.name)}`,
    '',
    line('Name', s.name), line('Company', s.company), line('Email', s.email), line('Message', s.message?.slice(0, 600)),
    '',
    `Deal in the CRM: ${crmDeal(s.dealId)}`, s.href && `Dashboard: ${s.href}`,
  ].filter(x => x !== null).join('\n'))
}

/** A proposal was created, approved or sent back with changes. */
export async function notifyProposal(kind: 'created' | 'approved' | 'changes', p: { shareId: string; titleLine: string; countrySlug: string; creator?: { name?: string; email?: string; company?: string } | null; message?: string; dealId?: string | null }, origin: string) {
  if (!cliqConfigured() || quiet(p.creator?.email)) return
  const owner = ownerForCountry(p.countrySlug)
  const head = kind === 'created' ? 'New instant proposal' : kind === 'approved' ? 'Proposal APPROVED by the client' : 'Client asked for changes on a proposal'
  const text = [
    `${head} for ${mention(owner.email, owner.name)}`,
    '',
    line('Proposal', p.titleLine), line('Client', [p.creator?.name, p.creator?.company].filter(Boolean).join(', ')), line('Email', p.creator?.email),
    line('Their note', p.message?.slice(0, 600)),
    '',
    `Proposal: ${origin}/proposals/${p.shareId}`,
    p.dealId ? `Deal in the CRM: ${crmDeal(p.dealId)}` : null,
    `Dashboard: ${origin}/staff/proposals?item=${encodeURIComponent(p.shareId)}`,
  ].filter(x => x !== null).join('\n')
  await postToCliq(text)
}

/** The 1-working-day reminder: still "New". Rif is the backup on every reminder. */
export async function notifyOverdue(items: { kind: string; label: string; ownerEmail: string; ownerName: string; href: string }[]) {
  if (!cliqConfigured() || !items.length) return
  const rif = personByEmail('rif-at.wanwang@movingwalls.com')
  const text = [
    `Still waiting for a reply after 1 working day (backup: ${rif ? mention(rif.email, rif.name) : '@Rif'})`,
    '',
    ...items.map(i => `• ${i.kind}: ${typed(i.label)} (${mention(i.ownerEmail, i.ownerName)}) ${i.href}`),
    '',
    'Mark it Replied, Deal or Not a lead on the dashboard and the reminder stops.',
  ].join('\n')
  await postToCliq(text)
}
