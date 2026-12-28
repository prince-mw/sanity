import 'server-only'

// Zoho CRM, server side only: creates a Lead from the website's own form,
// attaches the ad mock-up to it and reads back the owner the CRM assigned.
// Auth is a "self client" refresh token (made once at api-console.zoho.com);
// the access token is refreshed here and kept in memory. Nothing in this
// file reaches the browser. Scopes, all needed once AUTO_DEALS_SINCE is set:
//   ZohoCRM.modules.leads.ALL,ZohoCRM.modules.deals.ALL,ZohoCRM.modules.contacts.ALL,
//   ZohoCRM.modules.accounts.ALL,ZohoCRM.modules.notes.CREATE,
//   ZohoCRM.modules.attachments.CREATE,ZohoCRM.coql.READ,ZohoCRM.users.READ
// (leads.ALL and attachments.CREATE alone are enough while deals are off).
//
// Env (Amplify, staging first): ZOHO_CRM_CLIENT_ID, ZOHO_CRM_CLIENT_SECRET,
// ZOHO_CRM_REFRESH_TOKEN, optional ZOHO_ACCOUNTS_URL / ZOHO_API_URL for a
// non-US data centre (e.g. https://accounts.zoho.in, https://www.zohoapis.in),
// optional ZOHO_LEAD_RULE_ID (a Lead Assignment Rule id to apply on create).

const ACCOUNTS = (process.env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.com').replace(/\/$/, '')
const API = (process.env.ZOHO_API_URL || 'https://www.zohoapis.com').replace(/\/$/, '')

export const crmConfigured = () =>
  !!(process.env.ZOHO_CRM_CLIENT_ID && process.env.ZOHO_CRM_CLIENT_SECRET && process.env.ZOHO_CRM_REFRESH_TOKEN)

let cached: { token: string; until: number } | null = null

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: process.env.ZOHO_CRM_CLIENT_ID!,
    client_secret: process.env.ZOHO_CRM_CLIENT_SECRET!,
    refresh_token: process.env.ZOHO_CRM_REFRESH_TOKEN!,
  })
  const r = await fetch(`${ACCOUNTS}/oauth/v2/token`, { method: 'POST', body, cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) throw new Error(`Zoho token refresh failed: ${j.error ?? r.status}`)
  cached = { token: j.access_token, until: Date.now() + (Number(j.expires_in) || 3600) * 1000 }
  return cached.token
}

async function api(path: string, init: RequestInit): Promise<{ ok: boolean; status: number; json: any }> {
  const r = await fetch(`${API}/crm/v8${path}`, { ...init, cache: 'no-store', headers: { Authorization: `Zoho-oauthtoken ${await accessToken()}`, ...(init.headers ?? {}) } })
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) }
}

/**
 * The separate complaints in a refused row. With one, Zoho puts it on the row itself; with
 * several it answers MULTIPLE_OR_MULTI_ERRORS and lists them under details.errors (seen live
 * 22 Dec 2026: a repeat email plus a second field, which lost two proposal leads).
 */
type ZohoError = { code?: string; details?: { api_name?: string; id?: string; duplicate_record?: { id?: string } } }
const errorsOf = (row: any): ZohoError[] => Array.isArray(row?.details?.errors) ? row.details.errors : row ? [row] : []
/** Every field Zoho named that we sent, so all of them can be dropped in one go. */
const refusedFields = (row: any, data: Record<string, unknown>) => errorsOf(row).map(e => e?.details?.api_name).filter((f): f is string => !!f && f in data)

export type LeadInput = {
  name: string; firstName?: string; lastName?: string; email: string; company?: string; country?: string; phone?: string
  description: string
  pageUrl?: string
  utm?: Partial<Record<'source' | 'medium' | 'campaign' | 'term' | 'content' | 'gclid' | 'fbclid', string>>
  /** Optional custom fields (e.g. Mockup_Site, Mockup_URL). Dropped one by one if the CRM doesn't have them yet. */
  extra?: Record<string, string | undefined>
}

/**
 * Creates the lead. Fields the CRM rejects (an unknown custom field, a country
 * spelling not in the picklist) are dropped and the create is retried, so a
 * lead is never lost to a missing field. Returns the Zoho record id.
 */
export async function createLead(input: LeadInput): Promise<string> {
  const [first, ...rest] = input.name.trim().split(/\s+/)
  // Last_Name is mandatory in this CRM; the Zoho forms leave it optional, so a first name alone fills it
  const firstName = input.firstName ?? (rest.length ? first : undefined)
  const last = input.lastName || (input.firstName ? '' : rest.join(' ')) || input.firstName || first
  const record: Record<string, unknown> = {
    First_Name: firstName && firstName !== last ? firstName : undefined,
    Last_Name: last,
    Email: input.email,
    Company: input.company || undefined,
    Phone: input.phone || undefined,
    Lead_Source: 'Website / Webform',
    Lead_Status: 'New Lead',
    Description: input.description,
    First_Visited_URL: input.pageUrl,
    UTM_Source: input.utm?.source, UTM_Medium: input.utm?.medium, UTM_Term: input.utm?.term,
    UTM_Content: input.utm?.content, UTM_GCLID: input.utm?.gclid, UTM_FBCLID: input.utm?.fbclid,
    Country1: input.country || undefined,
    ...Object.fromEntries(Object.entries(input.extra ?? {}).filter(([, v]) => v)),
  }
  const rule = process.env.ZOHO_LEAD_RULE_ID
  const send = (data: Record<string, unknown>) =>
    api('/Leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: [data], ...(rule ? { lar_id: rule } : {}) }) })

  let data = { ...record }
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await send(data)
    const row = res.json?.data?.[0]
    if (res.ok && row?.code === 'SUCCESS') return String(row.details.id)
    // The person is already a lead (Email is unique in this CRM). Never drop the email to get
    // round it: that made a second lead nobody could reply to (Rif, 22 Dec 2026). Add the new
    // request to the existing lead instead, which also moves its Modified Time to now.
    // Only the Email match counts: another unique field can belong to someone else's lead.
    const twin = errorsOf(row).find(e => e.code === 'DUPLICATE_DATA' && e.details?.api_name === 'Email')
    if (twin) {
      const existing = String(twin.details?.duplicate_record?.id ?? twin.details?.id ?? '') || await findLeadByEmail(input.email)
      if (existing) { await addRequestToLead(existing, input); return existing }
    }
    // Zoho names the fields it didn't like: drop them and try again
    const bad = refusedFields(row, data)
    if (bad.includes('Email')) throw new Error(`Zoho refused the email: ${JSON.stringify(row).slice(0, 300)}`)
    if (bad.length) {
      for (const f of bad) delete data[f]
      // Phone is unique too: an office number already on a colleague's lead is kept as text
      if (bad.includes('Phone')) data.Description = `${data.Description}\nPhone (also on another lead): ${input.phone ?? '-'}`
      if (bad.includes('Country1')) data.Description = `${data.Description}\nCountry (as typed): ${input.country ?? '-'}`
      continue
    }
    throw new Error(`Zoho lead create failed: ${JSON.stringify(row ?? res.json).slice(0, 300)}`)
  }
  throw new Error('Zoho lead create failed after retries')
}

/** The id of the lead with this email, if there is one. */
export async function findLeadByEmail(email: string): Promise<string | null> {
  const res = await api(`/Leads/search?email=${encodeURIComponent(email)}&fields=id`, { method: 'GET' })
  const id = res.json?.data?.[0]?.id
  return id ? String(id) : null
}

/**
 * A repeat request from someone who is already a lead: the new request goes on top of the
 * lead's description (the older text stays under it) and the
 * update moves Modified Time and Last Activity Time to now, so sorting leads by either puts it
 * first. (Most Recent Visit belongs to SalesIQ: Zoho ignores writes to it.) Created Time is
 * set by Zoho and can't be changed. Owner, status and the other fields are left as they are.
 */
async function addRequestToLead(id: string, input: LeadInput): Promise<void> {
  const when = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const block = [
    `New request ${when} UTC`,
    input.description,
    [input.name && `Name: ${input.name}`, input.company && `Company: ${input.company}`, input.phone && `Phone: ${input.phone}`, input.country && `Country: ${input.country}`].filter(Boolean).join(' · '),
  ].filter(Boolean).join('\n')
  await addNoteToLead(id, block, {
    // what this request was for; the lead-source fields of the first visit are kept
    Mockup_Site: input.extra?.Mockup_Site, Proposal_Status: input.extra?.Proposal_Status,
  })
}

/** Updates fields on a lead; unknown fields are dropped the same way. */
export async function updateLead(id: string, fields: Record<string, string | undefined>): Promise<void> {
  let data: Record<string, unknown> = Object.fromEntries(Object.entries(fields).filter(([, v]) => v))
  for (let attempt = 0; attempt < 4 && Object.keys(data).length; attempt++) {
    const res = await api(`/Leads/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: [data] }) })
    const row = res.json?.data?.[0]
    if (res.ok && row?.code === 'SUCCESS') return
    const bad = refusedFields(row, data)
    if (bad.length) { for (const f of bad) delete data[f]; continue }
    throw new Error(`Zoho lead update failed: ${JSON.stringify(row ?? res.json).slice(0, 300)}`)
  }
}

/**
 * Puts a note on top of the lead's description and keeps what is under it: the first request
 * and anything the sales team typed there. Never write Description directly on an existing
 * lead: "Send to our team" did, and wiped the notes (Rif, 22 Dec 2026).
 * If the old text can't be read (tried twice), the description is left alone, `fields` are
 * saved and this throws, so the caller records that the CRM missed the note.
 */
export async function addNoteToLead(id: string, note: string, fields: Record<string, string | undefined> = {}): Promise<void> {
  const read = async () => {
    const res = await api(`/Leads/${id}?fields=Description`, { method: 'GET' })
    return res.ok ? res.json?.data?.[0] : undefined
  }
  const lead = await read() ?? await read()
  if (!lead) {
    await updateLead(id, fields)
    throw new Error(`Zoho lead ${id}: description not readable, note not added`)
  }
  const old = String(lead.Description ?? '').trim()
  // Zoho's Description (textarea) holds 32,000 characters; keep the newest text
  await updateLead(id, { ...fields, Description: (old ? `${note}\n\n---\n\n${old}` : note).slice(0, 32000) })
}

/** The owner the CRM assigned (name and email), for the "your contact" message. */
export async function getLeadOwner(id: string): Promise<{ name: string; email: string | null } | null> {
  const res = await api(`/Leads/${id}?fields=Owner`, { method: 'GET' })
  const owner = res.json?.data?.[0]?.Owner
  if (!owner?.name) return null
  return { name: String(owner.name), email: owner.email ? String(owner.email) : null }
}

async function attach(module: 'Leads' | 'Deals', id: string, file: { name: string; type: string; bytes: Uint8Array }): Promise<void> {
  const fd = new FormData()
  fd.append('file', new Blob([Buffer.from(file.bytes)], { type: file.type }), file.name)
  const res = await api(`/${module}/${id}/Attachments`, { method: 'POST', body: fd })
  if (!res.ok) throw new Error(`Zoho attachment failed: ${res.status}`)
}
/** Attaches a file (e.g. the mock-up PNG) to the lead. */
export async function attachToLead(leadId: string, file: { name: string; type: string; bytes: Uint8Array }): Promise<void> { await attach('Leads', leadId, file) }

/* ------------------------------------------------------------------ deals
 * Website leads that show intent become deals (Rif, 18 Dec 2026; lib/staff/deals.ts decides).
 * Needs a refresh token with more scopes than Release 1's: leads.ALL, deals.ALL, contacts.ALL,
 * accounts.ALL, notes.CREATE, attachments.CREATE (all ZohoCRM.modules.*), ZohoCRM.coql.READ
 * and ZohoCRM.users.READ.
 */

const post = (path: string, body: unknown, method = 'POST') => api(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const why = (res: { status: number; json: any }) => JSON.stringify(res.json?.data?.[0] ?? res.json).slice(0, 300) || String(res.status)

/** A value for a COQL query, or null when it can't be put in one: Zoho has no working escape for a quote. */
const quoted = (v: string) => /['\\]/.test(v) ? null : `'${v}'`
async function coql(select_query: string): Promise<any[]> {
  const res = await post('/coql', { select_query })
  if (res.status === 204) return [] // nothing found
  if (!res.ok) throw new Error(`Zoho query failed: ${why(res)}`)
  return res.json?.data ?? []
}

export type LeadState = { converted: boolean; dealId: string | null; contactId: string | null }
/** Whether a lead has been converted, and into which deal and contact. Null: no such lead. */
export async function leadState(id: string): Promise<LeadState | null> {
  if (!/^\d+$/.test(id)) return null
  // Zoho leaves converted leads out of a plain query, so they are asked for first
  const [row] = await coql(`select id, Converted_Deal, Converted_Contact from Leads where id = '${id}' and Converted__s = true limit 1`)
  const ref = (v: any) => v ? String(v.id ?? v) : null
  if (row) return { converted: true, dealId: ref(row.Converted_Deal), contactId: ref(row.Converted_Contact) }
  const res = await api(`/Leads/${id}?fields=id`, { method: 'GET' })
  if (res.ok && res.json?.data?.[0]) return { converted: false, dealId: null, contactId: null }
  if (res.status === 204 || res.status === 404 || res.json?.code === 'INVALID_DATA' || res.json?.data?.[0]?.code === 'INVALID_DATA') return null
  throw new Error(`Zoho lead not readable: ${why(res)}`)
}

export async function findContactByEmail(email: string): Promise<{ id: string; accountId: string | null } | null> {
  const q = quoted(email)
  if (!q) return null
  const [c] = await coql(`select id, Account_Name.id from Contacts where Email = ${q} limit 1`)
  return c ? { id: String(c.id), accountId: c['Account_Name.id'] ? String(c['Account_Name.id']) : null } : null
}

/** An account with exactly this name, so a colleague's company isn't created twice. */
async function findAccount(name?: string): Promise<string | null> {
  const q = name ? quoted(name) : null
  if (!q) return null
  const [a] = await coql(`select id from Accounts where Account_Name = ${q} limit 1`)
  return a ? String(a.id) : null
}

export type DealPipeline = 'AdTech' | 'MediaTech'
/** The person's open deal from the website in this pipeline: a new request joins it instead of making a second. */
export async function findOpenDeal(email: string, pipeline: DealPipeline): Promise<string | null> {
  const q = quoted(email)
  if (!q) return null
  const rows = await coql(`select id, Stage, Pipeline from Deals where (Contact_Name.Email = ${q} and Contact_Lead_Source = 'Website / Webform') order by Created_Time desc limit 20`)
  const open = rows.find(d => d.Pipeline === pipeline && !isClosed(d.Stage))
  return open ? String(open.id) : null
}

/** Whether this deal is still being worked on (not Closed Won or Closed Lost). */
export async function dealIsOpen(id: string): Promise<boolean> {
  const [d] = await coql(`select id, Stage from Deals where id = '${id}' limit 1`)
  return !!d && !isClosed(d.Stage)
}
const isClosed = (stage: unknown) => /^closed|\blost\b|\bwon\b/i.test(String(stage ?? ''))

let users: { at: number; byEmail: Map<string, string> } | null = null
async function userId(email?: string | null): Promise<string | null> {
  if (!email) return null
  if (!users || Date.now() - users.at > 3600_000) {
    const byEmail = new Map<string, string>()
    for (let page = 1; page <= 5; page++) {
      const res = await api(`/users?type=ActiveUsers&page=${page}&per_page=200`, { method: 'GET' })
      if (!res.ok) throw new Error(`Zoho users not readable: ${why(res)}`)
      for (const u of res.json?.users ?? []) byEmail.set(String(u.email).toLowerCase(), String(u.id))
      if (!res.json?.info?.more_records) break
    }
    users = { at: Date.now(), byEmail }
  }
  return users.byEmail.get(email.toLowerCase()) ?? null
}

// These choices were renamed in the CRM: it shows (and normally takes) the first name, but the
// API name behind it is the second. Send what people see; fall back when Zoho refuses it.
const API_NAME: Record<string, string> = {
  AdTech: 'Demand 2022', MediaTech: 'Supply 2022', Qualification: 'Prospecting',
  'Adtech -Traditional': 'Adtech-Tech Fees', 'Mediatech - Fixed Subscription': 'Mediatech- Fixed Subscription',
}

export type DealInput = {
  name: string; pipeline: DealPipeline; closing: string; country?: string; company?: string
  ownerEmail?: string | null   // the market lead; null keeps the lead's CRM owner
}
const dealRecord = (d: DealInput): Record<string, unknown> => ({
  Deal_Name: d.name.slice(0, 120), Closing_Date: d.closing, Stage: 'Qualification', Pipeline: d.pipeline,
  revenue_type: d.pipeline === 'AdTech' ? 'Adtech -Traditional' : 'Mediatech - Fixed Subscription',
  ...(d.country ? { Country: d.country } : {}),
})

/** Swaps or drops the deal fields Zoho refused. False when there is nothing left to change. */
function repairDeal(row: any, deal: Record<string, unknown>): boolean {
  let changed = false
  for (const f of refusedFields(row, deal)) {
    const other = API_NAME[String(deal[f])]
    if (other) { deal[f] = other; changed = true } else if (f === 'Country') { delete deal[f]; changed = true }
  }
  return changed
}

/**
 * Converts a lead into a contact, an account and (with `deal`) a deal. The lead's attachments move
 * to the deal. Returns the ids; `already` when someone converted it first.
 */
export async function convertLead(leadId: string, o: { contactId?: string | null; accountId?: string | null; deal?: DealInput; ownerEmail?: string | null }): Promise<LeadState & { already?: boolean }> {
  const deal = o.deal ? dealRecord(o.deal) : null
  const owner = await userId(o.deal?.ownerEmail ?? o.ownerEmail).catch(e => { console.error('[crm] owner lookup failed', (e as Error).message); return null })
  let contactId = o.contactId ?? null, accountId = o.accountId ?? (contactId ? null : await findAccount(o.deal?.company).catch(() => null)), assign = !!owner
  for (let attempt = 0; attempt < 7; attempt++) {
    const res = await post(`/Leads/${leadId}/actions/convert`, { data: [{
      overwrite: false, notify_lead_owner: false, notify_new_entity_owner: true,
      ...(contactId ? { Contacts: { id: contactId } } : {}), ...(accountId ? { Accounts: { id: accountId } } : {}),
      ...(assign ? { assign_to: { id: owner } } : {}), ...(deal ? { Deals: deal, move_attachments_to: { api_name: 'Deals' } } : {}),
    }] })
    const row = res.json?.data?.[0] ?? res.json
    if (res.ok && row?.code === 'SUCCESS') return { converted: true, dealId: row.details?.Deals?.id ? String(row.details.Deals.id) : null, contactId: row.details?.Contacts?.id ? String(row.details.Contacts.id) : contactId }
    const errs = errorsOf(row)
    if (errs.some(e => e.code === 'ID_ALREADY_CONVERTED')) { const s = await leadState(leadId); if (s?.converted) return { ...s, already: true } }
    const twin = errs.find(e => e.code === 'DUPLICATE_DATA')
    const twinId = twin?.details?.duplicate_record?.id ?? twin?.details?.id
    if (twinId && !contactId) { contactId = String(twinId); accountId = null; continue }
    if (deal && repairDeal(row, deal)) continue
    if (assign && errs.some(e => e.details?.api_name === 'assign_to')) { assign = false; continue }
    throw new Error(`Zoho convert failed: ${why(res)}`)
  }
  throw new Error('Zoho convert failed after retries')
}

/** A deal for someone who is already a contact (their lead was converted earlier). */
export async function createDeal(d: DealInput, contact: { id: string; accountId: string | null }): Promise<string> {
  const deal: Record<string, unknown> = { ...dealRecord(d), Contact_Lead_Source: 'Website / Webform', Contact_Name: { id: contact.id }, ...(contact.accountId ? { Account_Name: { id: contact.accountId } } : {}) }
  const owner = await userId(d.ownerEmail).catch(() => null)
  if (owner) deal.Owner = { id: owner }
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await post('/Deals', { data: [deal] })
    const row = res.json?.data?.[0]
    if (res.ok && row?.code === 'SUCCESS') return String(row.details.id)
    const spare = refusedFields(row, deal).filter(f => f === 'Contact_Lead_Source' || f === 'Owner')
    for (const f of spare) delete deal[f]
    if (!repairDeal(row, deal) && !spare.length) throw new Error(`Zoho deal create failed: ${why(res)}`)
  }
  throw new Error('Zoho deal create failed after retries')
}

export async function updateDeal(id: string, fields: Record<string, string | undefined>): Promise<void> {
  const data = Object.fromEntries(Object.entries(fields).filter(([, v]) => v))
  if (!Object.keys(data).length) return
  const res = await post(`/Deals/${id}`, { data: [data] }, 'PUT')
  if (!res.ok || res.json?.data?.[0]?.code !== 'SUCCESS') throw new Error(`Zoho deal update failed: ${why(res)}`)
}

export async function addDealNote(id: string, title: string, text: string): Promise<void> {
  const res = await post(`/Deals/${id}/Notes`, { data: [{ Note_Title: title.slice(0, 120), Note_Content: text.slice(0, 30000) }] })
  if (!res.ok || res.json?.data?.[0]?.code !== 'SUCCESS') throw new Error(`Zoho note failed: ${why(res)}`)
}

/** Puts another person (a colleague who approved, say) on the deal as a contact of the same company. */
export async function addPersonToDeal(dealId: string, p: { name: string; email: string }): Promise<void> {
  let id = (await findContactByEmail(p.email))?.id
  if (!id) {
    const [d] = await coql(`select id, Account_Name.id from Deals where id = '${dealId}' limit 1`)
    const parts = (p.name || p.email.split('@')[0]).trim().split(/\s+/)
    const last = parts.pop()!
    const account = d?.['Account_Name.id']
    const res = await post('/Contacts', { data: [{ First_Name: parts.join(' ') || undefined, Last_Name: last, Email: p.email, Lead_Source: 'Website / Webform', ...(account ? { Account_Name: { id: String(account) } } : {}) }] })
    const row = res.json?.data?.[0]
    id = row?.code === 'SUCCESS' ? row.details.id : row?.details?.duplicate_record?.id
    if (!id) throw new Error(`Zoho contact create failed: ${why(res)}`)
  }
  const res = await post(`/Deals/${dealId}/Contact_Roles/${id}`, { data: [{}] }, 'PUT')
  if (!res.ok) throw new Error(`Zoho contact not linked to the deal: ${why(res)}`)
}

export type WebsiteLead = { id: string; name: string; email: string; company: string; country: string; interest: string; businessType: string; message: string; proposalStatus: string; createdAt: string; ownForm: boolean }
const PAGE = 2000, MAX_PAGES = 5 // Zoho gives at most 2,000 rows per query
/**
 * Unconverted website leads created since `iso`, newest first (the Zoho forms' leads included).
 * Reads every page: the team's bulk imports carry the same lead source (thousands at
 * once), so a "newest 200" limit would push real enquiries out of sight.
 */
export async function recentWebsiteLeads(iso: string): Promise<WebsiteLead[]> {
  const when = new Date(iso).toISOString().slice(0, 19) + '+00:00'
  const byId = new Map<string, any>() // a lead arriving between two pages shifts the rest: keep each once
  for (let page = 0; ; page++) {
    if (page === MAX_PAGES) { console.error(`[crm] more than ${PAGE * MAX_PAGES} website leads since ${iso}: the oldest were not read`); break }
    const rows = await coql(`select id, First_Name, Last_Name, Email, Company, Country1, Interested_In, Business_Type1, Proposal_Status, Lead_Status, Inquiry_Updated, Description, Created_Time from Leads where ((Lead_Source = 'Website / Webform' and Created_Time >= '${when}') and Converted__s = false) order by Created_Time desc limit ${page * PAGE}, ${PAGE}`)
    for (const r of rows) byId.set(String(r.id), r)
    if (rows.length < PAGE) break
  }
  const s = (v: unknown) => v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v)
  return [...byId.values()].filter(r => r.Email && !/junk|lost|not qualified|unqualified/i.test(s(r.Lead_Status))).map(r => ({
    id: String(r.id), name: [r.First_Name, r.Last_Name].filter(Boolean).join(' '), email: s(r.Email).toLowerCase(), company: s(r.Company), country: s(r.Country1),
    interest: s(r.Interested_In), businessType: s(r.Business_Type1), proposalStatus: s(r.Proposal_Status), createdAt: s(r.Created_Time),
    message: s(r.Inquiry_Updated) || s(r.Description), ownForm: s(r.Description).startsWith('Website form:'),
  }))
}

/** Attaches a file to a deal. */
export async function attachToDeal(dealId: string, file: { name: string; type: string; bytes: Uint8Array }): Promise<void> { await attach('Deals', dealId, file) }
