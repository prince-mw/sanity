import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { isAuthed } from '@/lib/insights/auth'
import { CRM_TAG } from '@/lib/insights/leads'

// POST → clears the cached CRM data (Leads & Deals and Pipeline tabs) so the next page load reads Zoho Analytics
// again, e.g. right after a manual Zoho Analytics sync. Requires the dashboard login cookie.

const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }

export async function POST() {
  if (!(await isAuthed())) return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401, headers })
  revalidateTag(CRM_TAG)
  return NextResponse.json({ ok: true }, { headers })
}
