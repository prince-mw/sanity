import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { getSubmission, patchSubmission, isTeamStatus } from '@/lib/staff/leadsStore'
import { getProposalByShareId, setTeamFields } from '@/lib/proposal/store'

// The team's follow-up status on the staff dashboard (Rif, 18 Dec 2026):
//   POST /api/staff/status { kind: 'lead' | 'proposal', id, status: 'new' | 'replied' | 'deal' | 'not-lead' }
// Signed-in staff only. Records who set it and when.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const staff = await readStaff()
  if (!staff) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  const b = await req.json().catch(() => ({})) as { kind?: unknown; id?: unknown; status?: unknown }
  if (!isTeamStatus(b.status) || typeof b.id !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const set = { teamStatus: b.status, statusBy: staff.name, statusAt: new Date().toISOString() }
  try {
    if (b.kind === 'proposal') {
      const doc = await getProposalByShareId(b.id)
      if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      await setTeamFields(doc._id, set)
    } else if (b.kind === 'lead') {
      if (!await getSubmission(b.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      await patchSubmission(b.id, set)
    } else return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  } catch (e) {
    console.error('[staff/status] save failed', e)
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 503 })
  }
  return NextResponse.json({ ok: true, ...set })
}
