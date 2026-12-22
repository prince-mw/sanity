import { NextRequest, NextResponse } from 'next/server'
import { emailCanReceive, EMAIL_REFUSED } from '@/lib/emailCheck'

// Can this address receive mail? Asked where an email is typed and kept in the browser before anything
// is sent (a colleague acting on a proposal). It says nothing about whether we know the person.
//   POST /api/email-check { email } → { ok } or { ok: false, error }

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({})) as { email?: unknown }
  const email = typeof b.email === 'string' ? b.email.trim().slice(0, 200) : ''
  if (await emailCanReceive(email)) return NextResponse.json({ ok: true })
  return NextResponse.json({ ok: false, error: EMAIL_REFUSED })
}
