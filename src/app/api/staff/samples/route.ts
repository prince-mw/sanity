import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { saveSubmission, removeSamples, showSamples } from '@/lib/staff/leadsStore'
import { sampleSubmissions, addSampleProposals } from '@/lib/staff/samples'
import { removeSampleProposals } from '@/lib/proposal/store'

// Sample data for trying the staff dashboard (Rif, 18 Dec 2026): three
// made-up submissions per market for each tab, all marked sample: true.
//   POST /api/staff/samples { action: 'add' | 'remove' }
// Signed-in staff only, and never on movingwalls.com itself.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const staff = await readStaff()
  if (!staff) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  if (!await showSamples()) return NextResponse.json({ error: 'Sample data is only for staging and the preview.' }, { status: 403 })
  const b = await req.json().catch(() => ({})) as { action?: string }
  try {
    if (b.action === 'remove') return NextResponse.json({ ok: true, removed: await removeSamples() + await removeSampleProposals() })
    if (b.action === 'add') {
      await removeSamples(); await removeSampleProposals() // never twice
      let n = 0
      for (const s of sampleSubmissions()) if (await saveSubmission(s)) n++
      n += await addSampleProposals()
      return NextResponse.json({ ok: true, added: n })
    }
  } catch (e) {
    console.error('[staff/samples] failed', e)
    return NextResponse.json({ error: 'This site cannot save to Sanity (check its Sanity key).' }, { status: 503 })
  }
  return NextResponse.json({ error: 'Bad request' }, { status: 400 })
}
