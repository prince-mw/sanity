// The scoring rules of the company AI classes (Rif, 23 Dec 2026). Pure code: no server, no storage.
//   Ask a question 5 · answer one 5, right or wrong · no limit per person.
//   Showcase vote: first choice counts 2, second choice 1, never your own group.
//   1st place 50, 2nd 30, 3rd 20, for everyone in the group. Recognition only, no prizes.

export const TALK = 5
export const PLACE_POINTS = [50, 30, 20]
export const MAX_GROUPS = 10
export const DEFAULT_GROUPS = 6

export type ClassNo = 1 | 2 | 3 | 4
export const CLASSES: Record<ClassNo, { title: string; question: string; unit: 'Group' | 'Team' }> = {
  1: { title: 'Build your first dashboard', question: 'Which dashboard is the best?', unit: 'Group' },
  2: { title: 'Vibe coding', question: 'Which platform is the most interesting?', unit: 'Group' },
  3: { title: 'Teach AI your job', question: 'Which task saves the most time?', unit: 'Group' },
  4: { title: 'Team build day', question: 'Which platform would you use at work?', unit: 'Team' },
}
export const CLASS_NOS: ClassNo[] = [1, 2, 3, 4]
export const isClassNo = (k: unknown): k is ClassNo => k === 1 || k === 2 || k === 3 || k === 4

export type Phase = 'setup' | 'open' | 'closed'
export type Vote = { a: number; b: number }            // group numbers; b = 0 when there is no second choice
export type Result = { g: number; score: number; firsts: number; place: number; pts: number }
export type Labels = Record<string, { name?: string; title?: string }>
export type ClassState = { phase: Phase; n: number; labels: Labels; res: Result[] }
export type State = { cur: ClassNo } & { [K in `c${ClassNo}`]?: ClassState }
/** One document per person. Per class: g group, v vote, q questions asked, a questions answered. */
export type Person = { id: string; name: string; guest?: boolean; host?: boolean }
  & { [K in `${'g' | 'q' | 'a'}${ClassNo}`]?: number } & { [K in `v${ClassNo}`]?: Vote }

export const num = (p: Person, f: 'g' | 'q' | 'a', k: ClassNo): number => p[`${f}${k}` as const] ?? 0
export const voteOf = (p: Person, k: ClassNo): Vote | null => p[`v${k}` as const] ?? null
export const classOf = (s: State, k: ClassNo): ClassState => s[`c${k}` as const] ?? { phase: 'setup', n: DEFAULT_GROUPS, labels: {}, res: [] }
export const groupName = (s: State, k: ClassNo, g: number) => classOf(s, k).labels[`g${g}`]?.name || `${CLASSES[k].unit} ${g}`

/** Counts the votes of class k. More first choices breaks a tie; after that the place is shared. */
export function tally(s: State, people: Person[], k: ClassNo): Result[] {
  const rows: Result[] = Array.from({ length: classOf(s, k).n }, (_, i) => ({ g: i + 1, score: 0, firsts: 0, place: 0, pts: 0 }))
  const at = rows.slice()
  for (const p of people) {
    const v = voteOf(p, k), own = num(p, 'g', k)
    if (!v) continue
    const a = at[v.a - 1], b = at[v.b - 1]
    if (a && v.a !== own) { a.score += 2; a.firsts++ }
    if (b && v.b !== own && v.b !== v.a) b.score += 1
  }
  rows.sort((x, y) => y.score - x.score || y.firsts - x.firsts || x.g - y.g)
  rows.forEach((r, i) => {
    const prev = rows[i - 1]
    r.place = prev && prev.score === r.score && prev.firsts === r.firsts ? prev.place : i + 1
    r.pts = r.score ? PLACE_POINTS[r.place - 1] ?? 0 : 0
  })
  return rows
}

export type BoardRow = { id: string; name: string; asked: number; answered: number; showcase: number; total: number; rank: number }

/** Everyone's points over the four classes. Hosts run the class, so they are not ranked. */
export function scoreboard(s: State, people: Person[]): BoardRow[] {
  const rows = people.filter(p => !p.host).map(p => {
    let asked = 0, answered = 0, showcase = 0
    for (const k of CLASS_NOS) {
      asked += num(p, 'q', k) * TALK
      answered += num(p, 'a', k) * TALK
      const c = classOf(s, k)
      if (c.phase === 'closed') showcase += c.res.find(r => r.g === num(p, 'g', k))?.pts ?? 0
    }
    return { id: p.id, name: p.name, asked, answered, showcase, total: asked + answered + showcase, rank: 0 }
  }).sort((x, y) => y.total - x.total || x.name.localeCompare(y.name))
  rows.forEach((r, i) => { const prev = rows[i - 1]; r.rank = prev && prev.total === r.total ? prev.rank : i + 1 })
  return rows
}

/** Why this vote can't be taken, or null when it is fine. */
export function voteProblem(v: Vote, own: number, n: number): string | null {
  const ok = (g: number) => Number.isInteger(g) && g >= 1 && g <= n
  if (!ok(v.a)) return 'Choose your first choice.'
  if (v.b !== 0 && !ok(v.b)) return 'Choose your second choice again.'
  if (v.a === v.b) return 'Choose two different groups.'
  if (own && (v.a === own || v.b === own)) return 'You can’t vote for your own group.'
  return null
}

/** What the browser gets: no email addresses, and no votes except your own (hosts also see those of people they added). */
export type HostPerson = { id: string; name: string; guest: boolean; group: number; asked: number; answered: number; voted: boolean; vote: Vote | null }
export type ClassView = {
  k: ClassNo; phase: Phase; live: boolean
  groups: { g: number; name: string; title: string; members: string[] }[]
  me: { name: string; known: boolean; host: boolean; group: number; vote: Vote | null }
  res: Result[]; voted: number; voters: number
  board: (Omit<BoardRow, 'id'> & { me: boolean })[]
  final: { people: { name: string; total: number; rank: number }[]; teams: { name: string; title: string; members: string[] }[] } | null
  host: { people: HostPerson[]; labels: Labels } | null
}
