// Checks for the class scoring rules: npx -y tsx src/lib/class/points.check.ts
import { classOf, scoreboard, tally, voteProblem, type Person, type State } from './points'

let bad = 0
const check = (m: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}${ok ? '' : `: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`); if (!ok) bad++ }
const P = (id: string, g: number, a = 0, b = 0, x: Partial<Person> = {}): Person => ({ id, name: id, g1: g, ...(a ? { v1: { a, b } } : {}), ...x })
const open: State = { cur: 1, c1: { phase: 'open', n: 4, labels: {}, res: [] } }
const short = (r: ReturnType<typeof tally>) => r.map(x => [x.g, x.score, x.place, x.pts])

check('first choice 2, second 1', short(tally(open, [P('a', 1, 2, 3), P('b', 2, 3, 1), P('c', 3, 2, 1)], 1)), [[2, 4, 1, 50], [3, 3, 2, 30], [1, 2, 3, 20], [4, 0, 4, 0]])
check('own group never counts', short(tally(open, [P('a', 1, 1, 2)], 1))[0], [2, 1, 1, 50])
check('more first choices breaks a tie', short(tally(open, [P('a', 4, 1, 0), P('b', 4, 3, 2), P('c', 1, 3, 2)], 1)).slice(0, 3), [[3, 4, 1, 50], [1, 2, 2, 30], [2, 2, 3, 20]])
check('a full tie shares the place, the next one is skipped', short(tally(open, [P('a', 4, 1, 3), P('b', 4, 2, 3), P('c', 4, 1, 0), P('d', 4, 2, 0)], 1)).slice(0, 3), [[1, 4, 1, 50], [2, 4, 1, 50], [3, 2, 3, 20]])
check('no votes, no points', tally(open, [P('a', 1)], 1).every(r => r.pts === 0), true)
const people = [P('ann', 2, 0, 0, { q1: 2, a2: 3 }), P('bob', 3, 0, 0, { q1: 1 }), P('cat', 2), P('host', 0, 2, 0, { host: true, q1: 9 })]
const closed: State = { cur: 2, c1: { ...classOf(open, 1), phase: 'closed', res: tally(open, people, 1) } }
check('scoreboard: everyone in the winning group, both classes, hosts left out', scoreboard(closed, people).map(r => [r.name, r.total, r.rank]), [['ann', 75, 1], ['cat', 50, 2], ['bob', 5, 3]])
check('open voting gives no showcase points yet', scoreboard({ ...open }, people).map(r => [r.name, r.total]), [['ann', 25], ['bob', 5], ['cat', 0]])
check('vote rules', [voteProblem({ a: 2, b: 3 }, 1, 4), voteProblem({ a: 2, b: 0 }, 1, 4), voteProblem({ a: 1, b: 2 }, 1, 4) !== null, voteProblem({ a: 2, b: 2 }, 1, 4) !== null, voteProblem({ a: 9, b: 0 }, 1, 4) !== null, voteProblem({ a: 0, b: 2 }, 1, 4) !== null], [null, null, true, true, true, true])
process.exit(bad ? 1 : 0)
