import { saveSubmission, patchSubmission } from '@/lib/staff/leadsStore'
import { notifyNewSubmission } from '@/lib/staff/notify'
import { siteOrigin } from '@/lib/siteAddress'
import { emailCanReceive, EMAIL_REFUSED } from '@/lib/emailCheck'
import { NextRequest, NextResponse } from 'next/server'
import { writeClient } from '@/sanity/lib/client'
import { readIntent } from '@/lib/staff/intent'
import { autoDeals, ensureDeal, pipelineFor, requestText } from '@/lib/staff/deals'
import { createLead, attachToLead, crmConfigured, getLeadOwner } from '@/lib/zoho-crm'
import { grantCookie, readGrant, isStaffEmail, testerGrant } from '@/lib/mockup/access'
import { readProposalGrant, proposalCookie, testerProposalGrant } from '@/lib/proposal/access'
import { BUSINESS_TYPES, INTERESTS, HIDDEN_LEAD_FIELDS } from '@/lib/leadFields'

// The website's own lead form (replaces Zoho Forms on the inventory pages).
//   1. validate + spam checks
//   2. save a leadSubmission document in Sanity (durable copy)
//   3. create the lead in Zoho CRM (the CRM's assignment rule picks the owner),
//      attach the mock-up if there is one, read the owner back
//   3b. a mock-up, or an enquiry whose message shows intent, becomes a deal at once (lib/staff/deals)
//   4. record the CRM id (or the error, for a retry) on the document
//   5. for a mock-up registration: set the signed cookie that unlocks this one site
// The browser fires the GA4 conversion on a 200 (production only), so tracking
// no longer depends on a Zoho iframe.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_MOCKUP_BYTES = 4 * 1024 * 1024
const PURPOSES = new Set(['enquiry', 'mockup', 'proposal'])

type Body = {
  name?: string; firstName?: string; lastName?: string; businessType?: string; interest?: string; email?: string; company?: string; country?: string; phone?: string; message?: string
  purpose?: string; siteId?: string; siteName?: string; pageUrl?: string
  utm?: Record<string, string>
  mockup?: string            // data:image/png;base64,...
  consent?: string | boolean // proposal registration: the newsletter + contact consent
  website?: string           // honeypot: must stay empty
  startedAt?: number         // when the form opened; bots submit instantly
}

// One connection can send 5 forms an hour (per server instance; enough to stop a loop). Colleagues and local tests are not counted.
const HOURLY = 5, sentBy = new Map<string, number[]>()
function tooMany(req: NextRequest): boolean {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  if (!ip || /^(::1|127\.|::ffff:127\.)/.test(ip)) return false
  const now = Date.now(), hist = (sentBy.get(ip) ?? []).filter(t => now - t < 3600_000)
  if (hist.length >= HOURLY) return true
  if (sentBy.size > 5000) sentBy.clear()
  sentBy.set(ip, [...hist, now])
  return false
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  let b: Body
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }

  const firstName = str(b.firstName, 60), lastName = str(b.lastName, 60)
  const name = [firstName, lastName].filter(Boolean).join(' ') || str(b.name, 120), email = str(b.email, 200).toLowerCase(), company = str(b.company, 160), country = str(b.country, 80)
  const phone = str(b.phone, 40), message = str(b.message, 2000), purpose = PURPOSES.has(String(b.purpose)) ? String(b.purpose) : 'enquiry'
  const siteId = str(b.siteId, 80), siteName = str(b.siteName, 200), pageUrl = str(b.pageUrl, 500)

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Please enter your name and a valid email.' }, { status: 400 })
  // The Zoho form's required fields (lib/leadFields): the same lead reaches the CRM whichever form sent it.
  const businessType = (BUSINESS_TYPES as readonly string[]).includes(str(b.businessType)) ? str(b.businessType) : ''
  const interest = (INTERESTS as readonly string[]).includes(str(b.interest)) ? str(b.interest) : ''
  if (!company || !country || !/\d{5,}/.test(phone.replace(/\D/g, '')) || !businessType || !interest) return NextResponse.json({ error: 'Please fill in every field marked as required.' }, { status: 400 })
  if (purpose === 'enquiry' && !message) return NextResponse.json({ error: 'Please tell us a little about your request.' }, { status: 400 })
  if (str(b.website)) return NextResponse.json({ ok: true }) // honeypot filled: pretend success, store nothing
  if (typeof b.startedAt === 'number' && Date.now() - b.startedAt < 2500) return NextResponse.json({ ok: true })
  // After the bot checks, so bots cause no lookups. Colleagues testing are never looked up.
  if (!isStaffEmail(email) && !await emailCanReceive(email)) return NextResponse.json({ error: EMAIL_REFUSED, field: 'email' }, { status: 400 })

  // Proposal registration: one person, one lead. A company address makes no lead, but it is only typed,
  // not verified, so it gets an ordinary grant: its own proposals, never everyone's.
  if (purpose === 'proposal') {
    if (!company || !country) return NextResponse.json({ error: 'Please add your company and country.' }, { status: 400 })
    if (!(b.consent === true || b.consent === 'on' || b.consent === 'true')) return NextResponse.json({ error: 'Please tick the consent box.' }, { status: 400 })
    const g = await readProposalGrant()
    if (g?.tester) return NextResponse.json({ ok: true, owner: null, leadId: null, tester: true })
    if (isStaffEmail(email)) { const res = NextResponse.json({ ok: true, owner: null, leadId: null, tester: true }); res.cookies.set(proposalCookie(g && g.email === email ? { ...g, at: Date.now() } : { ...testerProposalGrant(email), name, company, country, tester: false })); return res }
    if (g && g.email === email) { const res = NextResponse.json({ ok: true, owner: g.owner, leadId: g.leadId }); res.cookies.set(proposalCookie({ ...g, at: Date.now() })); return res }
  }

  // One mock-up per person: a visitor already registered for another site is sent to sales.
  if (purpose === 'mockup') {
    const g = await readGrant()
    if (g?.tester) return NextResponse.json({ ok: true, owner: null, leadId: null, tester: true })
    // staff testing the tool: unlock everything, create nothing
    if (isStaffEmail(email)) { const res = NextResponse.json({ ok: true, owner: null, leadId: null, tester: true }); res.cookies.set(grantCookie(testerGrant(email))); return res }
    if (g && g.siteId !== siteId) return NextResponse.json({ error: 'already-used', siteName: g.siteName, owner: g.owner }, { status: 409 })
    if (g && g.siteId === siteId) return NextResponse.json({ ok: true, owner: g.owner, leadId: g.leadId })
  }

  if (!isStaffEmail(email) && tooMany(req)) return NextResponse.json({ error: 'We already have several requests from you. Our team will be in touch soon.' }, { status: 429 })

  const utm = Object.fromEntries(
    ['source', 'medium', 'campaign', 'term', 'content', 'gclid', 'fbclid']
      .map(k => [k, str(b.utm?.[k] ?? b.utm?.[`utm_${k}`], 200)]).filter(([, v]) => v),
  ) as Record<string, string>

  // Mock-up image, if any
  let mockup: { bytes: Uint8Array; type: string } | null = null
  if (purpose === 'mockup' && typeof b.mockup === 'string') {
    const m = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(b.mockup)
    if (m) {
      const bytes = Buffer.from(m[2], 'base64')
      if (bytes.length <= MAX_MOCKUP_BYTES) mockup = { bytes, type: m[1] }
    }
  }

  // 1. durable copy in Sanity (and a public URL for the image, for the CRM email)
  let docId: string | null = null, mockupUrl: string | null = null
  if (process.env.SANITY_API_TOKEN || process.env.PROPOSAL_STORE === 'file') {
    try {
      let mockupAsset: { _type: 'image'; asset: { _type: 'reference'; _ref: string } } | undefined
      if (mockup && process.env.SANITY_API_TOKEN && process.env.PROPOSAL_STORE !== 'file') {
        const asset = await writeClient.assets.upload('image', Buffer.from(mockup.bytes), { filename: `mockup-${siteId || 'site'}.png`, contentType: mockup.type })
        mockupAsset = { _type: 'image', asset: { _type: 'reference', _ref: asset._id } }
        mockupUrl = asset.url
      }
      docId = await saveSubmission({
        submittedAt: new Date().toISOString(), purpose, name, firstName, lastName, email, company, phone, businessType, interest, country, message,
        siteId, siteName, pageUrl: pageUrl || undefined, utm, mockup: mockupAsset, teamStatus: 'new',
      })
    } catch (e) {
      console.error('[leads] Sanity write failed', e)
    }
  }

  const description = [
    `Website form: ${purpose === 'mockup' ? 'ad mock-up' : purpose === 'proposal' ? 'instant proposal registration' : 'enquiry'}${siteName ? ` for ${siteName}` : ''}`,
    `I am a: ${businessType}`, `Interested in: ${interest}`,
    pageUrl && `Page: ${pageUrl}`,
    mockupUrl && `Mock-up image: ${mockupUrl}`,
    message && `Message: ${message}`,
  ].filter(Boolean).join('\n')

  // Read while the lead is being created, so the visitor doesn't wait for both. Null: unreachable, the hourly check tries again.
  const intentRead = !autoDeals() || purpose === 'proposal' ? Promise.resolve(undefined) : purpose === 'mockup' ? Promise.resolve('advertise' as const) : readIntent({ message, interest, businessType })

  // 2. CRM
  let crmId: string | null = null, crmError: string | null = null, owner: { name: string; email: string | null } | null = null
  if (crmConfigured()) {
    try {
      crmId = await createLead({ name, firstName, lastName, email, company, country, phone, description, pageUrl, utm, extra: { ...HIDDEN_LEAD_FIELDS, Business_Type1: businessType, Interested_In: interest, Inquiry_Updated: message || undefined, Mockup_Site: siteName || undefined, Proposal_Status: purpose === 'proposal' ? 'Registered' : undefined } }) // Mockup_URL is set on "Send to our team" — that's what the CRM email fires on
      if (mockup) await attachToLead(crmId, { name: `ad-mockup-${siteId || 'site'}-draft.png`, type: mockup.type, bytes: mockup.bytes }).catch(e => console.error('[leads] attachment failed', e))
      owner = await getLeadOwner(crmId).catch(() => null)
    } catch (e) {
      crmError = String((e as Error).message ?? e).slice(0, 300)
      console.error('[leads] CRM failed', crmError)
    }
  } else {
    crmError = 'CRM not configured'
  }

  // 3b. deal
  const intent = await intentRead
  let dealId: string | null = null, dealError: string | null = null
  if (crmId && intent && intent !== 'none') {
    try { dealId = (await ensureDeal({ leadId: crmId, email, name, company, country, pipeline: pipelineFor({ intent, interest, businessType }), ...requestText({ purpose, message, siteName, pageUrl, interest, businessType }) })).dealId } catch (e) {
      dealError = String((e as Error).message ?? e).slice(0, 300)
      console.error('[leads] deal failed, the hourly check tries again', dealError)
    }
  }
  if (docId) await patchSubmission(docId, { crmId: crmId ?? undefined, crmError: crmError ?? undefined, intent: intent ?? undefined, dealId: dealId ?? undefined, dealError: dealError ?? undefined }).catch(() => {})

  // Tell the team in Cliq (#Website Leads), with the market lead @mentioned. Never blocks the visitor.
  if (docId && purpose !== 'proposal') await notifyNewSubmission({ _id: docId, purpose, name, email, company, country, businessType, interest, message, siteName, pageUrl, dealId }, siteOrigin(req)).catch(e => console.error('[leads] Cliq post failed', e))

  // Nothing could be saved (CRM not connected, Sanity token can't write): never block the
  // visitor over our back end. Log it loudly so the submission can be recovered from the logs.
  if (!docId && !crmId) console.error('[leads] NOT SAVED — fix the Sanity token / CRM keys:', JSON.stringify({ purpose, name, email, company, phone, businessType, interest, country, siteId, siteName, pageUrl, utm, message, crmError }))
  if (!docId && !crmId && purpose !== 'mockup') return NextResponse.json({ error: 'We could not save your details. Please email us instead.' }, { status: 502 })

  const res = NextResponse.json({ ok: true, owner, leadId: crmId, saved: !!(docId || crmId) })
  if (purpose === 'mockup') res.cookies.set(grantCookie({ email, siteId, siteName, leadId: crmId, owner, at: Date.now() }))
  if (purpose === 'proposal') res.cookies.set(proposalCookie({ email, name, company, country, leadId: crmId, owner, proposals: [], at: Date.now() }))
  return res
}
