import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { CLASSES, MAX_GROUPS, classOf, isClassNo, num, tally, voteProblem, type ClassState, type Vote } from '@/lib/class/points'
import { clearTest, guestId, isHost, personId, readClass, removePerson, savePerson, saveState, space, viewFor } from '@/lib/class/store'

// The class points page (/staff/class). Signed-in staff only; host actions are checked here, not only hidden.
//   GET  → what this person may see
//   POST { do, k, ... } → one action, answered with the fresh view. `k` is the class the page was showing.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const no = (error: string, status = 400) => NextResponse.json({ error }, { status })
const json = (v: unknown) => NextResponse.json(v, { headers: { 'cache-control': 'no-store' } })
const text = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''

export async function GET() {
  const staff = await readStaff()
  if (!staff) return no('Please sign in again.', 401)
  const sp = await space()
  try { return json(viewFor(await readClass(sp), staff, sp)) } catch (e) { console.error('[class] read failed', e); return no('The scores could not be read. Trying again.', 503) }
}

export async function POST(req: NextRequest) {
  const staff = await readStaff()
  if (!staff) return no('Please sign in again.', 401)
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const sp = await space(), host = isHost(staff.email), id = personId(staff.email)
  try {
    const { state, people } = await readClass(sp, true)
    const k = state.cur, c = classOf(state, k), me = people.find(p => p.id === id), unit = CLASSES[k].unit.toLowerCase()
    if (b.k !== k) return no('The class has just changed. Please try again.', 409)
    const validGroup = (g: unknown): g is number => Number.isInteger(g) && (g as number) >= 1 && (g as number) <= c.n
    const setClass = (set: Partial<ClassState>) => saveState(sp, { [`c${k}`]: { ...c, ...set } })
    const target = people.find(p => p.id === b.id && !p.host)
    const vote: Vote = { a: Number(b.a) || 0, b: Number(b.b) || 0 }

    const everyone: Record<string, () => Promise<string | void>> = {
      name: async () => {
        const name = text(b.name, 40)
        if (!name) return 'Type your name.'
        await savePerson(sp, id, { name, host })
      },
      join: async () => {
        if (host) return 'Hosts run the class, so they don’t join a group.'
        if (!me) return 'Type your name first.'
        if (!validGroup(b.g)) return `That ${unit} is no longer there. Choose another one.`
        if (c.phase === 'closed' || (c.phase === 'open' && num(me, 'g', k))) return 'Groups are fixed once voting opens. Ask Rif or Dinesh to move you.'
        await savePerson(sp, id, { [`g${k}`]: b.g })
      },
      vote: async () => {
        if (c.phase !== 'open') return 'Voting is not open.'
        if (!me) return 'Type your name first.'
        if (!host && !num(me, 'g', k)) return `Choose your ${unit} first.`
        const problem = voteProblem(vote, num(me, 'g', k), c.n)
        if (problem) return problem
        await savePerson(sp, id, { [`v${k}`]: vote })
      },
    }
    const hosts: Record<string, () => Promise<string | void>> = {
      class: async () => {
        if (!isClassNo(b.to)) return 'Bad request'
        await saveState(sp, { cur: b.to })
      },
      groups: async () => {
        const n = Number(b.n)
        if (c.phase !== 'setup') return `Set the number of ${unit}s before voting opens.`
        if (!Number.isInteger(n) || n < 2 || n > MAX_GROUPS) return `Choose between 2 and ${MAX_GROUPS}.`
        if (people.some(p => num(p, 'g', k) > n)) return `Someone is in the last ${unit}. Move them first.`
        await setClass({ n })
      },
      label: async () => {
        if (!validGroup(b.g)) return 'Bad request'
        await setClass({ labels: { ...c.labels, [`g${b.g}`]: { name: text(b.name, 40), title: text(b.title, 80) } } })
      },
      open: () => setClass({ phase: 'open', res: [] }),
      close: async () => {
        if (c.phase !== 'open') return 'Voting is not open.'
        await setClass({ phase: 'closed', res: [] })          // stop new votes first, then count
        const now = await readClass(sp, true)
        await saveState(sp, { [`c${k}`]: { ...classOf(now.state, k), res: tally(now.state, now.people, k) } })
      },
      point: async () => {
        const f = b.why === 'q' || b.why === 'a' ? b.why : null, d = b.d === 1 || b.d === -1 ? b.d : 0
        if (!target || !f || !d) return 'Bad request'
        if (d < 0 && num(target, f, k) < 1) return 'There are no points to take back.'
        await savePerson(sp, target.id, {}, { [`${f}${k}`]: d })
      },
      move: async () => {
        if (!target || !(b.g === 0 || validGroup(b.g))) return 'Bad request'
        await savePerson(sp, target.id, { [`g${k}`]: b.g })
      },
      add: async () => {
        const name = text(b.name, 40)
        if (!name) return 'Type a name.'
        if (people.some(p => p.name.toLowerCase() === name.toLowerCase())) return `${name} is already on the list. Add a last name.`
        await savePerson(sp, guestId(), { name, guest: true })
      },
      'guest-vote': async () => {
        if (!target?.guest) return 'Bad request'
        if (c.phase !== 'open') return 'Voting is not open.'
        const problem = voteProblem(vote, num(target, 'g', k), c.n)
        if (problem) return problem
        await savePerson(sp, target.id, { [`v${k}`]: vote })
      },
      remove: async () => {
        if (!target?.guest) return 'Only people you added can be removed.'
        await removePerson(sp, target.id)
      },
      clear: async () => {
        if (sp !== 'test') return 'Only test scores can be cleared.'
        await clearTest()
      },
    }
    const what = String(b.do)
    if (Object.hasOwn(hosts, what) && !host) return no('Only Rif and Dinesh can do that.', 403)
    const run = Object.hasOwn(everyone, what) ? everyone[what] : Object.hasOwn(hosts, what) ? hosts[what] : null
    if (!run) return no('Bad request')
    const problem = await run()
    if (problem) return no(problem)
    return json(viewFor(await readClass(sp, true), staff, sp))
  } catch (e) {
    console.error('[class] save failed', e)
    return no('That did not save. Please try again.', 503)
  }
}
