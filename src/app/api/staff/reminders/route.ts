import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { siteOrigin } from '@/lib/siteAddress'
import { listSubmissions, patchSubmission, overdue, ownerOf, isTest } from '@/lib/staff/leadsStore'
import { listAllProposals, setTeamFields } from '@/lib/proposal/store'
import { sweepDeals } from '@/lib/staff/deals'
import { notifyOverdue, cliqConfigured } from '@/lib/staff/notify'

// The 1-working-day reminder (Rif, 18 Dec 2026): anything still "New" one
// working day (Mon-Fri, Malaysia time) after it arrived is posted once to
// Cliq, @mentioning the market lead with Rif as backup.
//   GET /api/staff/reminders?key=<REMINDER_SECRET>
// Called every hour, Mon-Fri, by a scheduler outside the repo (AWS EventBridge, set up by DevOps).
// The same call checks for website leads that should be deals but aren't yet (lib/staff/deals), after
// the reminders, so it can never hold them up. It looks back 4 days, so weekend leads are read on Monday.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ok = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
const SINCE = Date.parse('2026-12-18T00:00:00+08:00') // nothing from before the dashboard existed

export async function GET(req: NextRequest) {
  const secret = process.env.REMINDER_SECRET
  const key = req.nextUrl.searchParams.get('key') ?? ''
  if (!secret || !ok(key, secret)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const origin = siteOrigin(req)
  let posted = 0, note: string | undefined
  try { if (cliqConfigured()) posted = await remind(origin); else note = 'Cliq not configured' } catch (e) { console.error('[reminders] failed', e); note = 'Reminders failed' }
  const deals = await sweepDeals(origin).catch(e => { console.error('[deals] hourly check failed', e); return { made: 0, read: 0, failed: 1 } })
  return NextResponse.json({ ok: note !== 'Reminders failed', posted, note, deals }, { status: note === 'Reminders failed' ? 500 : 200 })
}

async function remind(origin: string): Promise<number> {
  const now = new Date().toISOString()
  const items: { kind: string; label: string; ownerEmail: string; ownerName: string; href: string; done: () => Promise<void> }[] = []

  for (const s of await listSubmissions(['mockup', 'enquiry'])) {
    if (s.remindedAt || s.sample || isTest(s) || Date.parse(s.submittedAt) < SINCE || !overdue(s)) continue
    const o = ownerOf(s)
    items.push({ kind: s.purpose === 'mockup' ? 'Mock-up' : 'Enquiry', label: [s.name, s.company, s.country].filter(Boolean).join(', '), ownerEmail: o.email, ownerName: o.name,
      href: `${origin}/staff/${s.purpose === 'mockup' ? 'mockups' : 'enquiries'}?item=${encodeURIComponent(s._id)}`, done: () => patchSubmission(s._id, { remindedAt: now }) })
  }
  for (const p of await listAllProposals()) {
    if (p.remindedAt || p.sample || /@movingwalls\.com$/i.test(p.creator?.email ?? '') || Date.parse(p.createdAt) < SINCE || !overdue({ createdAt: p.createdAt, teamStatus: p.teamStatus })) continue
    const o = p.owner ?? { name: 'Rif', email: 'rif-at.wanwang@movingwalls.com' }
    items.push({ kind: 'Proposal', label: [p.titleLine, p.creator?.company].filter(Boolean).join(', '), ownerEmail: o.email, ownerName: o.name,
      href: `${origin}/staff/proposals?item=${encodeURIComponent(p.shareId)}`, done: () => setTeamFields(p._id, { remindedAt: now }) })
  }
  if (!items.length) return 0
  await notifyOverdue(items.slice(0, 30))
  await Promise.all(items.slice(0, 30).map(i => i.done().catch(() => {})))
  return Math.min(items.length, 30)
}
