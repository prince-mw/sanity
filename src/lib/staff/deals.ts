import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { writeClient } from '@/sanity/lib/client'
import {
  crmConfigured, leadState, findContactByEmail, findOpenDeal, dealIsOpen, convertLead, createDeal, updateDeal, updateLead, addNoteToLead, addDealNote,
  addPersonToDeal, attachToLead, attachToDeal, recentWebsiteLeads, type DealPipeline, type LeadState,
} from '@/lib/zoho-crm'
import { isStaffEmail } from '@/lib/mockup/access'
import { listAllProposals, setTeamFields } from '@/lib/proposal/store'
import { listSubmissions, patchSubmission, countrySlugOf, isTest } from './leadsStore'
import { ownerForCountry } from './people'
import { notifyDeal } from './notify'
import { readIntent, type Intent } from './intent'

// Website leads become deals by themselves (Rif's rule, 18 Dec 2026):
//   a proposal or an ad mock-up       → a deal, always
//   an enquiry whose message shows it → a deal, at once (intent.ts reads the message)
//   no clear intent                   → stays a lead; the market lead can still mark it Deal
// AdTech = buying ads and airtime. MediaTech = media owners listing their inventory with us.
// The owner is the market lead for the country. Someone with an open website deal gets the new
// request added to it, never a second deal.
//
// AUTO_DEALS_SINCE (an ISO time) switches it on, for what arrives from that moment. Unset, the
// site behaves as before and no older lead is ever converted.

const SINCE = () => Date.parse(process.env.AUTO_DEALS_SINCE ?? '')
export const autoDeals = () => crmConfigured() && !Number.isNaN(SINCE()) && SINCE() <= Date.now()

export const dealUrl = (id: string) => `https://crm.zoho.com/crm/tab/Potentials/${id}`

/** What the message says wins; without it, what they picked on the form. */
export function pipelineFor(o: { intent?: Intent | null; interest?: string | null; businessType?: string | null }): DealPipeline {
  if (o.intent === 'advertise') return 'AdTech'
  if (o.intent === 'list') return 'MediaTech'
  if (/^advertising/i.test(o.interest ?? '')) return 'AdTech'
  if (/^selling/i.test(o.interest ?? '')) return 'MediaTech'
  return o.businessType === 'Media Owner' ? 'MediaTech' : 'AdTech'
}

export type DealRequest = {
  leadId: string; email: string; name?: string; company?: string; country?: string
  pipeline: DealPipeline
  what: string                 // "Instant proposal", the note's title
  text: string                 // the request, for the note
  url?: string                 // the proposal's public link
  startDate?: string | null    // campaign start, if they gave one
}

const day = (t: number) => new Date(t).toISOString().slice(0, 10)

/** Makes the deal, or adds the request to the person's open one. Throws when Zoho refuses. */
export async function ensureDeal(r: DealRequest): Promise<{ dealId: string; created: boolean }> {
  const state = await leadState(r.leadId)
  const contact = await findContactByEmail(r.email)
  // the team may have converted this very lead by hand already: that deal is the one, whatever its pipeline
  const own = state?.dealId && await dealIsOpen(state.dealId) ? state.dealId : null
  const open = own ?? (contact ? await findOpenDeal(r.email, r.pipeline) : null)
  const note = [r.text, r.url && `Link: ${r.url}`].filter(Boolean).join('\n')

  if (open) {
    await addDealNote(open, `${r.what} from the website`, note)
    if (r.url) await updateDeal(open, { Proposal_Link: r.url }).catch(e => console.error('[deals] link not saved', (e as Error).message))
    // the leftover lead goes onto the same contact, so the person isn't both a lead and a client
    if (state && !state.converted) await convertLead(r.leadId, { contactId: contact?.id, accountId: contact?.accountId }).catch(e => console.error('[deals] leftover lead not converted', (e as Error).message))
    return { dealId: open, created: false }
  }

  const owner = ownerForCountry(countrySlugOf(r.country))
  const start = r.startDate ? Date.parse(r.startDate) : NaN
  const deal = {
    name: `${(r.company || r.name || r.email).trim().slice(0, 105)} (Marketing)`, pipeline: r.pipeline, country: r.country, company: r.company,
    closing: day(start > Date.now() ? start : Date.now() + 30 * 86_400_000), ownerEmail: owner.fallback ? null : owner.email,
  }
  let dealId: string | null = null
  if (state && !state.converted) {
    const done: LeadState & { already?: boolean } = await convertLead(r.leadId, { contactId: contact?.id, accountId: contact?.accountId, deal })
    dealId = done.dealId
  }
  if (!dealId) {
    // converted earlier and that deal is closed (or never made): a new deal on the same contact
    const c = contact ?? await findContactByEmail(r.email)
    if (!c) throw new Error('No lead or contact in the CRM for this person')
    dealId = await createDeal(deal, c)
  }
  // the deal exists from here on: a missing note or link must not make the caller try again
  if (r.url) await updateDeal(dealId, { Proposal_Link: r.url }).catch(e => console.error('[deals] link not saved', (e as Error).message))
  await addDealNote(dealId, `${r.what} from the website`, note).catch(e => console.error('[deals] note not saved', (e as Error).message))
  return { dealId, created: true }
}

/* -------------------------------------------------- later news about a lead */

/** The deal a lead became, or null while it is still a lead. `known` is the id we stored, if any. */
async function dealOf(leadId: string | null, email?: string, known?: string | null): Promise<string | null> {
  if (known) return known
  if (!leadId || !autoDeals()) return null
  const s = await leadState(leadId)
  if (!s?.converted) return null
  return s.dealId ?? (email ? await findOpenDeal(email, 'AdTech') : null)
}

type Subject = { leadId: string | null; dealId?: string | null; email?: string }
/** Tells the CRM what happened on a proposal: on the lead, or on the deal once it is one. */
export async function tellCrm(s: Subject, f: { url?: string; status?: string; note?: string; person?: { name: string; email: string } | null }, o: { leadOnly?: boolean } = {}): Promise<void> {
  if (!crmConfigured() || (!s.leadId && !s.dealId)) return
  const deal = await dealOf(s.leadId, s.email, s.dealId)
  if (!deal) { if (s.leadId) await updateLead(s.leadId, { Proposal_URL: f.url, Proposal_Status: f.status, Proposal_Note: f.note }); return }
  if (o.leadOnly) return
  await addDealNote(deal, `Proposal: ${f.status ?? 'updated'}`, [f.note, f.url && `Link: ${f.url}`].filter(Boolean).join('\n') || 'Updated on the website')
  if (f.url) await updateDeal(deal, { Proposal_Link: f.url }).catch(e => console.error('[deals] link not saved', (e as Error).message))
  if (f.person) await addPersonToDeal(deal, f.person).catch(e => console.error('[deals] person not added', (e as Error).message))
}

/** A reply sent from the dashboard, kept on the deal or the lead. */
export async function logReply(s: Subject, title: string, text: string): Promise<void> {
  if (!crmConfigured() || (!s.leadId && !s.dealId)) return
  const deal = await dealOf(s.leadId, s.email, s.dealId)
  if (deal) await addDealNote(deal, title, text)
  else if (s.leadId) await addNoteToLead(s.leadId, `${title} (${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC)\n${text}`)
}

/** The mock-up version the visitor chose to send. */
export async function sendMockupToCrm(s: Subject, files: { name: string; type: string; bytes: Uint8Array }[], note: string, url?: string): Promise<void> {
  const deal = await dealOf(s.leadId, s.email, s.dealId)
  if (deal) {
    for (const f of files) await attachToDeal(deal, f)
    await addDealNote(deal, 'Ad mock-up sent by the visitor', note)
  } else if (s.leadId) {
    for (const f of files) await attachToLead(s.leadId, f)
    await addNoteToLead(s.leadId, note, { Mockup_URL: url })
  }
}

/* ------------------------------------------------------------ hourly check
 * Runs with the reminders (/api/staff/reminders, every hour). Picks up what could not be done on
 * the spot (Claude or Zoho unreachable) and the leads the Zoho forms on other pages put straight
 * into the CRM. Each of those is read once: `leadIntent.<leadId>` remembers it, with no personal data.
 */
const fileStore = () => process.env.PROPOSAL_STORE === 'file'
const LEDGER = path.join(process.cwd(), '.proposals-dev', 'intent', 'ledger.json')
const ledgerFile = async (): Promise<Record<string, unknown>> => { try { return JSON.parse(await fs.readFile(LEDGER, 'utf8')) } catch { return {} } }
async function alreadyRead(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set()
  if (fileStore()) return new Set(Object.keys(await ledgerFile()))
  const docs = await writeClient.fetch<string[]>(`*[_id in $ids]._id`, { ids: ids.map(i => `leadIntent.${i}`) })
  return new Set(docs.map(d => d.replace('leadIntent.', '')))
}
async function remember(id: string, intent: Intent, dealId: string | null) {
  const rec = { intent, dealId, at: new Date().toISOString() }
  if (fileStore()) { await fs.mkdir(path.dirname(LEDGER), { recursive: true }); await fs.writeFile(LEDGER, JSON.stringify({ ...await ledgerFile(), [id]: rec })); return }
  await writeClient.createOrReplace({ _id: `leadIntent.${id}`, _type: 'leadIntent', ...rec })
}

const SETTLED = 5 * 60_000 // leave the last few minutes to the request that is still saving them

export async function sweepDeals(origin: string, budgetMs = 18_000): Promise<{ made: number; read: number; failed: number }> {
  const out = { made: 0, read: 0, failed: 0 }
  if (!autoDeals()) return out
  const since = SINCE(), until = Date.now() + budgetMs, settled = Date.now() - SETTLED
  const late = () => Date.now() > until
  const fail = (what: string, e: unknown) => { out.failed++; console.error(`[deals] ${what} failed`, (e as Error).message) }

  for (const s of await listSubmissions(['mockup', 'enquiry'])) {
    if (late()) return out
    const at = Date.parse(s.submittedAt)
    if (at < since || at > settled || !s.crmId || s.dealId || s.sample || isTest(s) || s.teamStatus === 'not-lead' || s.intent === 'none') continue
    try {
      const intent = s.purpose === 'mockup' ? 'advertise' : s.intent ?? await readIntent(s)
      if (!intent) { out.failed++; continue }
      out.read++
      if (intent === 'none') { await patchSubmission(s._id, { intent }); continue }
      const d = await ensureDeal({ leadId: s.crmId, email: s.email!, name: s.name, company: s.company, country: s.country, pipeline: pipelineFor({ intent }), ...requestText(s) })
      out.made++
      await patchSubmission(s._id, { intent, dealId: d.dealId, dealError: '' })
      await notifyDeal({ ...s, intent, dealId: d.dealId, href: `${origin}/staff/${s.purpose === 'mockup' ? 'mockups' : 'enquiries'}?item=${encodeURIComponent(s._id)}` }).catch(e => console.error('[deals] Cliq post failed', e))
    } catch (e) { fail(`submission ${s._id}`, e); await patchSubmission(s._id, { dealError: String((e as Error).message).slice(0, 300) }).catch(() => {}) }
  }

  for (const p of await listAllProposals()) {
    if (late()) return out
    const at = Date.parse(p.createdAt)
    if (at < since || at > settled || !p.leadId || p.dealId || p.sample || !p.creator?.email || isStaffEmail(p.creator.email) || p.teamStatus === 'not-lead') continue
    try {
      const d = await ensureDeal({ leadId: p.leadId, ...p.creator, pipeline: 'AdTech', what: 'Instant proposal', text: p.titleLine, url: `${origin}/proposals/${p.shareId}`, startDate: p.brief.startDate })
      out.made++
      await setTeamFields(p._id, { dealId: d.dealId, dealError: '' })
    } catch (e) { fail(`proposal ${p.shareId}`, e); await setTeamFields(p._id, { dealError: String((e as Error).message).slice(0, 300) }).catch(() => {}) }
  }

  const leads = (await recentWebsiteLeads(new Date(Math.max(since, Date.now() - 96 * 3600_000)).toISOString()))
    // our own form's leads are handled above, except a proposal request for a place with no sites yet: it has no document of its own
    .filter(l => !isStaffEmail(l.email) && Date.parse(l.createdAt) < settled && (!l.ownForm || l.proposalStatus === 'Requested'))
    // no message, no intent: bulk imports carry none, and must not use up the time real enquiries need
    .filter(l => l.message.trim() || l.proposalStatus === 'Requested')
  const done = await alreadyRead(leads.map(l => l.id))
  for (const l of leads) {
    if (late()) return out
    if (done.has(l.id)) continue
    try {
      const intent = l.proposalStatus === 'Requested' ? 'advertise' : await readIntent(l)
      if (!intent) { out.failed++; continue }
      out.read++
      if (intent === 'none') { await remember(l.id, intent, null); continue }
      const d = await ensureDeal({ leadId: l.id, email: l.email, name: l.name, company: l.company, country: l.country, pipeline: pipelineFor({ intent }), what: 'Enquiry', text: l.message })
      out.made++
      await remember(l.id, intent, d.dealId)
      await notifyDeal({ ...l, intent, dealId: d.dealId, href: null }).catch(e => console.error('[deals] Cliq post failed', e))
    } catch (e) { fail(`lead ${l.id}`, e) }
  }
  return out
}

/** How a form submission reads on the deal. */
export const requestText = (s: { purpose: string; message?: string; siteName?: string; pageUrl?: string; interest?: string; businessType?: string }) => ({
  what: s.purpose === 'mockup' ? 'Ad mock-up' : 'Enquiry',
  text: [s.siteName && `Site: ${s.siteName}`, s.businessType && `I am a: ${s.businessType}`, s.interest && `Interested in: ${s.interest}`, s.message && `Message: ${s.message}`, s.pageUrl && `Page: ${s.pageUrl}`].filter(Boolean).join('\n') || 'No message',
})
