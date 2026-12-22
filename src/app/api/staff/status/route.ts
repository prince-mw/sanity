import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { siteOrigin } from '@/lib/siteAddress'
import { autoDeals, ensureDeal, pipelineFor, requestText } from '@/lib/staff/deals'
import { getSubmission, patchSubmission, isTeamStatus, isTest } from '@/lib/staff/leadsStore'
import { getProposalByShareId, setTeamFields } from '@/lib/proposal/store'

// The team's follow-up status on the staff dashboard (Rif, 18 Dec 2026):
//   POST /api/staff/status { kind: 'lead' | 'proposal', id, status: 'new' | 'replied' | 'deal' | 'not-lead' }
// Signed-in staff only. Records who set it and when. Choosing Deal also makes the deal in the CRM
// when there isn't one yet; if Zoho refuses, the status stays as it was and the reason is shown.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_DEAL = 'Zoho CRM did not make the deal, so the status is unchanged. Try again in a minute.'
const refused = (e: unknown) => { console.error('[staff/status] deal failed', e); return null }

export async function POST(req: NextRequest) {
  const staff = await readStaff()
  if (!staff) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  const b = await req.json().catch(() => ({})) as { kind?: unknown; id?: unknown; status?: unknown }
  if (!isTeamStatus(b.status) || typeof b.id !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  let set: { teamStatus: typeof b.status; statusBy: string; statusAt: string; dealId?: string; dealError?: string } = { teamStatus: b.status, statusBy: staff.name, statusAt: new Date().toISOString() }
  try {
    if (b.kind === 'proposal') {
      const doc = await getProposalByShareId(b.id)
      if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      if (b.status === 'deal' && autoDeals() && doc.leadId && !doc.dealId && !doc.sample && doc.creator?.email) {
        const d = await ensureDeal({ leadId: doc.leadId, ...doc.creator, pipeline: 'AdTech', what: 'Instant proposal', text: doc.titleLine, url: `${siteOrigin(req)}/proposals/${doc.shareId}`, startDate: doc.brief.startDate }).catch(refused)
        if (!d) return NextResponse.json({ error: NO_DEAL }, { status: 502 })
        set = { ...set, dealId: d.dealId, dealError: '' }
      }
      await setTeamFields(doc._id, set)
    } else if (b.kind === 'lead') {
      const s = await getSubmission(b.id)
      if (!s) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      if (b.status === 'deal' && autoDeals() && s.crmId && !s.dealId && !s.sample && !isTest(s) && s.email) {
        const d = await ensureDeal({ leadId: s.crmId, email: s.email, name: s.name, company: s.company, country: s.country, pipeline: pipelineFor(s), ...requestText(s) }).catch(refused)
        if (!d) return NextResponse.json({ error: NO_DEAL }, { status: 502 })
        set = { ...set, dealId: d.dealId, dealError: '' }
      }
      await patchSubmission(b.id, set)
    } else return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  } catch (e) {
    console.error('[staff/status] save failed', e)
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 503 })
  }
  return NextResponse.json({ ok: true, ...set })
}
