import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { siteOrigin } from '@/lib/siteAddress'
import { sendEmail } from '@/lib/staff/email'
import { replyTarget, copies, leadMailFrom } from '@/lib/staff/reply'
import { logReply } from '@/lib/staff/deals'

// Sends the edited reply: POST /api/staff/reply { kind, id, subject, body }. Signed-in staff only.
// The address always comes from the stored request, never from the browser. Sending sets the
// follow-up status to Replied and logs the email on the CRM deal (or lead).

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const sending = new Map<string, number>() // a double click must not send twice

export async function POST(req: NextRequest) {
  const staff = await readStaff()
  if (!staff) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  const b = await req.json().catch(() => ({})) as { kind?: unknown; id?: unknown; subject?: unknown; body?: unknown }
  const subject = typeof b.subject === 'string' ? b.subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 200) : ''
  const body = typeof b.body === 'string' ? b.body.trim().slice(0, 10_000) : ''
  if (!subject || !body) return NextResponse.json({ error: 'Add a subject and a message first.' }, { status: 400 })
  const t = await replyTarget(b.kind, b.id, siteOrigin(req)).catch(() => null)
  if (!t) return NextResponse.json({ error: 'This request could not be opened. Reload the page and try again.' }, { status: 404 })
  if (t.sample) return NextResponse.json({ error: 'This is sample data, so nothing is sent.' }, { status: 400 })
  if (!leadMailFrom()) return NextResponse.json({ error: 'Sending from the dashboard is not switched on yet. Use your own email app.' }, { status: 503 })
  if (Date.now() - (sending.get(t.docId) ?? 0) < 60_000) return NextResponse.json({ error: 'A reply to this person was sent a moment ago.' }, { status: 409 })
  sending.set(t.docId, Date.now())
  const cc = copies(t)
  try { await sendEmail({ from: leadMailFrom(), to: t.to, cc, replyTo: t.owner.email, subject, text: body }) } catch (e) {
    sending.delete(t.docId)
    console.error('[staff/reply] send failed', e)
    return NextResponse.json({ error: 'The email was not sent. Your text is still here; please try again.' }, { status: 502 })
  }
  // It has gone out: from here nothing may look like a failure, or it would be sent twice.
  const set = { teamStatus: 'replied' as const, statusBy: staff.name, statusAt: new Date().toISOString() }
  await t.save(set).catch(e => console.error('[staff/reply] status not saved', e))
  await logReply(t.crm, `Reply sent by ${staff.name}`, `To: ${t.to}\nSubject: ${subject}\n\n${body}`).catch(e => console.error('[staff/reply] not logged in the CRM', e))
  return NextResponse.json({ ok: true, ...set })
}
