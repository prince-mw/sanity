import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { siteOrigin } from '@/lib/siteAddress'
import { replyTarget, writeDraft, copies, leadMailFrom } from '@/lib/staff/reply'

// A draft reply for one lead: POST /api/staff/draft { kind: 'lead' | 'proposal', id }. Signed-in staff only.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  if (!await readStaff()) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  const b = await req.json().catch(() => ({})) as { kind?: unknown; id?: unknown }
  const t = await replyTarget(b.kind, b.id, siteOrigin(req)).catch(() => null)
  if (!t) return NextResponse.json({ error: 'This request could not be opened. Reload the page and try again.' }, { status: 404 })
  return NextResponse.json({ to: t.to, cc: copies(t), replyTo: t.owner.email, message: t.message, canSend: !!leadMailFrom() && !t.sample, ...await writeDraft(t) }, { headers: { 'cache-control': 'no-store' } })
}
