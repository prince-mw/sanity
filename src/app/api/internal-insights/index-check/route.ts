import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/insights/auth'
import { isInsightsConfigured } from '@/lib/insights/google'
import { activeLocationPages } from '@/lib/insights/data'
import { checkDuePages } from '@/lib/insights/indexStatus'

// POST → checks the Google index status of a few location pages that are due (never checked, or over a week ago)
// and saves it privately (indexStatus.ts). Called in the background by the Location pages tab; returns
// { checked, due }. Requires the dashboard sign-in cookie.

export const dynamic = 'force-dynamic'

const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'private, no-store' }

export async function POST() {
  if ((await currentUser()) === null) return NextResponse.json({ error: 'Not signed in.' }, { status: 401, headers })
  if (!(await isInsightsConfigured())) return NextResponse.json({ checked: 0, due: 0 }, { headers })
  try {
    const pages = [...(await activeLocationPages()).keys()]
    if (!pages.length) return NextResponse.json({ checked: 0, due: 0 }, { headers })
    return NextResponse.json(await checkDuePages(pages), { headers })
  } catch {
    return NextResponse.json({ checked: 0, due: -1 }, { headers })
  }
}
