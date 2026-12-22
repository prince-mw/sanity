import 'server-only'

// Zoho CRM, server side only: creates a Lead from the website's own form,
// attaches the ad mock-up to it and reads back the owner the CRM assigned.
// Auth is a "self client" refresh token (made once at api-console.zoho.com
// with scopes ZohoCRM.modules.leads.ALL and ZohoCRM.modules.attachments.CREATE);
// the access token is refreshed here and kept in memory. Nothing in this
// file reaches the browser.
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
  const post = (data: Record<string, unknown>) =>
    api('/Leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: [data], ...(rule ? { lar_id: rule } : {}) }) })

  let data = { ...record }
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await post(data)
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

/** Attaches a file (e.g. the mock-up PNG) to the lead. */
export async function attachToLead(leadId: string, file: { name: string; type: string; bytes: Uint8Array }): Promise<void> {
  const fd = new FormData()
  fd.append('file', new Blob([Buffer.from(file.bytes)], { type: file.type }), file.name)
  const res = await api(`/Leads/${leadId}/Attachments`, { method: 'POST', body: fd })
  if (!res.ok) throw new Error(`Zoho attachment failed: ${res.status}`)
}
