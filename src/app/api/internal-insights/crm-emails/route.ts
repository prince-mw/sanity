import { NextResponse } from 'next/server'
import { isAuthed } from '@/lib/insights/auth'
import { syncCrmEmails } from '@/lib/insights/crmEmails'

// POST → one round of reading CRM emails for marketing enquiries (Sales follow-up reply times), about 20 seconds
// at most; the dashboard calls it again while enquiries are left. Requires the dashboard login cookie.

export const maxDuration = 60
const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }

export async function POST() {
  if (!(await isAuthed())) return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401, headers })
  try {
    return NextResponse.json({ ok: true, ...(await syncCrmEmails()) }, { headers })
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500, headers })
  }
}
