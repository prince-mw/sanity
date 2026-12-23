import 'server-only'
import { createHash, randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { headers } from 'next/headers'
import { writeClient } from '@/sanity/lib/client'
import type { Staff } from '@/lib/staff/auth'
import { classOf, groupName, num, scoreboard, voteOf, type ClassView, type Person, type State } from './points'

// Storage for the class points page (/staff/class): one state document and one
// document per person, so 30 people voting at once never overwrite each other.
// Sanity `classPoints` documents; PROPOSAL_STORE=file (local only) keeps JSON under .proposals-dev/.
// The dot in the id keeps names and votes private: the dataset is readable without a token.
// movingwalls.com and the test sites share one dataset, so each keeps its own scores.

const HOSTS = ['rif-at.wanwang@movingwalls.com', 'dinesh@movingwalls.com']
export const isHost = (email: string) => HOSTS.includes(email.trim().toLowerCase())
export const personId = (email: string) => `p-${createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 20)}`
export const guestId = () => `x-${randomUUID().replace(/-/g, '').slice(0, 20)}`

export type Space = 'live' | 'test'
export async function space(): Promise<Space> {
  const all = await headers()
  const h = (all.get('x-forwarded-host') ?? all.get('host') ?? '').split(',')[0].trim()
  return /^(www\.)?movingwalls\.com(:\d+)?$/i.test(h) ? 'live' : 'test'
}

type Doc = Record<string, unknown> & { _id: string }
type Data = { state: State; people: Person[] }
const TYPE = 'classPoints'
const docId = (sp: Space, id: string) => `${TYPE}.${sp}.${id}`

const fileStore = () => process.env.PROPOSAL_STORE === 'file'
const FILE = path.join(process.cwd(), '.proposals-dev', 'class-points.json')
let queue: Promise<unknown> = Promise.resolve()
const readAll = async (): Promise<Record<string, Doc>> => { try { return JSON.parse(await fs.readFile(FILE, 'utf8')) } catch { return {} } }
function editFile(f: (all: Record<string, Doc>) => void): Promise<void> {
  const run = queue.then(async () => { const all = await readAll(); f(all); await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(`${FILE}.tmp`, JSON.stringify(all, null, 1)); await fs.rename(`${FILE}.tmp`, FILE) })
  queue = run.catch(() => {})
  return run
}

// Every open page asks every few seconds; one read serves them all.
const CACHE_MS = 3000
const cache = new Map<Space, { at: number; data: Promise<Data> }>()

async function load(sp: Space): Promise<Data> {
  const docs = fileStore()
    ? Object.values(await readAll()).filter(d => d.space === sp)
    : await writeClient.fetch<Doc[]>(`*[_type == $type && space == $sp]`, { type: TYPE, sp })
  const state = docs.find(d => d._id === docId(sp, 'state')) as unknown as State | undefined
  const people = docs.filter(d => d.kind === 'person').map(d => ({ ...d, id: d._id.split('.').pop() }) as unknown as Person)
  return { state: { ...state, cur: state?.cur ?? 1 }, people }
}

export function readClass(sp: Space, fresh = false): Promise<Data> {
  const hit = cache.get(sp)
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.data
  const data = load(sp)
  cache.set(sp, { at: Date.now(), data })
  data.catch(() => { if (cache.get(sp)?.data === data) cache.delete(sp) })
  return data
}

async function save(sp: Space, id: string, base: Record<string, unknown>, set: Record<string, unknown>, inc?: Record<string, number>) {
  const _id = docId(sp, id)
  if (fileStore()) await editFile(all => {
    const d = (all[_id] ??= { _id, space: sp, ...base })
    Object.assign(d, set)
    for (const [f, n] of Object.entries(inc ?? {})) d[f] = (Number(d[f]) || 0) + n
  })
  else await writeClient.transaction()
    .createIfNotExists({ _id, _type: TYPE, space: sp, ...base })
    .patch(_id, p => {
      const q = p.set({ ...set, updatedAt: new Date().toISOString() })
      return inc ? q.setIfMissing(Object.fromEntries(Object.keys(inc).map(f => [f, 0]))).inc(inc) : q
    }).commit()
  cache.delete(sp)
}

export const saveState = (sp: Space, set: Record<string, unknown>) => save(sp, 'state', { kind: 'state', cur: 1 }, set)
export const savePerson = (sp: Space, id: string, set: Record<string, unknown>, inc?: Record<string, number>) => save(sp, id, { kind: 'person' }, set, inc)

export async function removePerson(sp: Space, id: string) {
  if (fileStore()) await editFile(all => { delete all[docId(sp, id)] })
  else await writeClient.delete(docId(sp, id))
  cache.delete(sp)
}

/** Test sites only: empties the test scores. Never touches the live ones. */
export async function clearTest() {
  if (fileStore()) await editFile(all => { for (const [id, d] of Object.entries(all)) if (d.space === 'test') delete all[id] })
  else await writeClient.delete({ query: `*[_type == $type && space == "test"]`, params: { type: TYPE } })
  cache.delete('test')
}

/** "aina.rahman@" becomes "Aina" until the person types their own name. */
const guessName = (s: Staff) => (s.name === s.email.split('@')[0] ? s.name.split(/[._]/)[0] : s.name).replace(/^./, c => c.toUpperCase())

export function viewFor({ state, people }: Data, staff: Staff, sp: Space): ClassView {
  const k = state.cur, c = classOf(state, k), id = personId(staff.email), host = isHost(staff.email)
  const mine = people.find(p => p.id === id)
  const sorted = people.slice().sort((x, y) => x.name.localeCompare(y.name))
  const membersOf = (g: number, kk = k) => sorted.filter(p => num(p, 'g', kk) === g).map(p => p.name)
  const board = scoreboard(state, people)
  const c4 = classOf(state, 4)
  return {
    k, phase: c.phase, live: sp === 'live',
    groups: Array.from({ length: c.n }, (_, i) => ({ g: i + 1, name: groupName(state, k, i + 1), title: c.labels[`g${i + 1}`]?.title ?? '', members: membersOf(i + 1) })),
    me: { name: mine?.name ?? guessName(staff), known: !!mine, host, group: mine ? num(mine, 'g', k) : 0, vote: mine ? voteOf(mine, k) : null },
    res: c.phase === 'closed' ? c.res : [],
    voted: people.filter(p => voteOf(p, k)).length, voters: people.filter(p => num(p, 'g', k) || voteOf(p, k)).length,
    board: board.map(({ id: rid, ...r }) => ({ ...r, me: rid === id })),
    final: c4.phase === 'closed' ? {
      people: board.filter(r => r.total && r.rank <= 3).map(r => ({ name: r.name, total: r.total, rank: r.rank })),
      teams: c4.res.filter(r => r.place === 1 && r.pts).map(r => ({ name: groupName(state, 4, r.g), title: c4.labels[`g${r.g}`]?.title ?? '', members: membersOf(r.g, 4) })),
    } : null,
    host: host ? {
      labels: c.labels,
      people: sorted.filter(p => !p.host).map(p => ({ id: p.id, name: p.name, guest: !!p.guest, group: num(p, 'g', k), asked: num(p, 'q', k), answered: num(p, 'a', k), voted: !!voteOf(p, k), vote: p.guest ? voteOf(p, k) : null })),
    } : null,
  }
}
