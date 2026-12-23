'use client'

// The AI class points page (Rif, 23 Dec 2026): colleagues choose a group, vote for the
// showcase and see the scoreboard; Rif and Dinesh run it from the Host tab.
// Everything on screen comes from /api/staff/class, asked again every few seconds.

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CLASSES, CLASS_NOS, PLACE_POINTS, TALK, type ClassView } from '@/lib/class/points'
import { HostPanel } from './HostPanel'
import { btn, card, field, PLACE } from './ui'

const POLL_MS = 6000
type Tab = 'vote' | 'scores' | 'host'
export type Act = (body: Record<string, unknown>, ok?: string) => Promise<boolean>

export function ClassPoints({ first }: { first: ClassView | null }) {
  const [v, setV] = useState(first)
  const [tab, setTab] = useState<Tab>('vote')
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [offline, setOffline] = useState(!first)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false), stamp = useRef(0)

  const refresh = useCallback(async () => {
    if (saving.current) return
    const my = ++stamp.current
    const r = await fetch('/api/staff/class', { cache: 'no-store' }).catch(() => null)
    if (r?.status === 401) { window.location.href = '/staff/login?back=/staff/class'; return }
    const j = r?.ok ? await r.json().catch(() => null) : null
    if (my !== stamp.current) return          // something newer is on its way
    setOffline(!j)
    if (j) setV(j)
  }, [])

  useEffect(() => {
    const fromHash = () => { const h = window.location.hash.slice(1); setTab(h === 'scores' || h === 'host' ? h : 'vote') }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    const tick = () => { if (document.visibilityState === 'visible') void refresh() }
    const t = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); window.removeEventListener('hashchange', fromHash); document.removeEventListener('visibilitychange', tick) }
  }, [refresh])

  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), msg.bad ? 7000 : 3500); return () => clearTimeout(t) }, [msg])

  const k = v?.k
  const act: Act = useCallback(async (body, ok) => {
    if (saving.current) return false
    saving.current = true; stamp.current++; setBusy(true)
    const r = await fetch('/api/staff/class', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k, ...body }) }).catch(() => null)
    const j = await r?.json().catch(() => null)
    saving.current = false; setBusy(false)
    if (r?.status === 401) { window.location.href = '/staff/login?back=/staff/class'; return false }
    if (!r?.ok || !j) { setMsg({ text: j?.error ?? 'That did not save. Check your internet and try again.', bad: true }); if (r?.status === 409) void refresh(); return false }
    setV(j); setOffline(false)
    if (ok) setMsg({ text: ok })
    return true
  }, [k, refresh])

  if (!v) return (
    <div className="bg-white text-gray-900">
      <section className="bg-[#2563eb] text-white mw-hero-top pb-10"><div className="mw-container"><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">AI class points</h1></div></section>
      <section className="bg-gray-50 mw-section"><div className="mw-container"><p role="alert" className={`${card} text-gray-700`}>The scores could not be loaded. This page keeps trying by itself.</p></div></section>
    </div>
  )

  const shown: Tab = tab === 'host' && !v.me.host ? 'vote' : tab
  const tabs: [Tab, string][] = [['vote', 'Vote'], ['scores', 'Scoreboard'], ...(v.me.host ? [['host', 'Host'] as [Tab, string]] : [])]
  return (
    <div className="bg-white text-gray-900">
      <section className="bg-[#2563eb] text-white mw-hero-top pb-8">
        <div className="mw-container">
          <div className="flex flex-wrap items-center gap-x-3">
            <span className="text-sm font-bold uppercase tracking-wider text-cyan-300">Moving Walls AI classes</span>
            <span className="ml-auto text-sm text-blue-100">{v.me.name} · <Link href="/api/staff/login?off=1" prefetch={false} className="inline-flex min-h-11 items-center underline">Sign out</Link></span>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Class {v.k}: {CLASSES[v.k].title}</h1>
          <nav aria-label="Class points" className="mt-6 flex gap-1 rounded-xl bg-white/10 p-1 ring-1 ring-white/15 sm:inline-flex">
            {tabs.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={id === shown ? 'page' : undefined}
                className={`flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold sm:flex-none sm:px-6 ${id === shown ? 'bg-white text-[#2563eb]' : 'text-white hover:bg-white/10'}`}>{label}</a>
            ))}
          </nav>
        </div>
      </section>

      <section className="bg-gray-50 mw-section-sm">
        <div className="mw-container">
          {offline && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">No connection. What you see may be old; this page keeps trying by itself.</p>}
          {shown === 'host' ? <HostPanel v={v} act={act} busy={busy} /> : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
              {shown === 'vote' ? <VoteTab key={v.k} v={v} act={act} busy={busy} /> : <Scores v={v} />}
              <Rules />
            </div>
          )}
        </div>
      </section>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[10000] flex justify-center px-4">
        {msg && <p className={`max-w-md rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${msg.bad ? 'bg-red-700' : 'bg-gray-900'}`}>{msg.text}</p>}
      </div>
    </div>
  )
}

function Rules() {
  const rows: [string, string][] = [['Ask a question', `${TALK}`], ['Answer one, right or wrong', `${TALK}`], ['1st in the showcase', `${PLACE_POINTS[0]}`], ['2nd in the showcase', `${PLACE_POINTS[1]}`], ['3rd in the showcase', `${PLACE_POINTS[2]}`]]
  return (
    <aside className={card}>
      <h2 className="text-lg font-bold">How to earn points</h2>
      <dl className="mt-3 divide-y divide-gray-100">
        {rows.map(([a, b]) => <div key={a} className="flex items-center justify-between gap-4 py-2.5"><dt className="text-sm text-gray-700">{a}</dt><dd className="text-base font-bold tabular-nums text-[#2563eb]">{b}</dd></div>)}
      </dl>
      <p className="mt-3 max-w-prose text-sm text-gray-600">Showcase points go to everyone in the group. In the vote, a first choice counts 2 and a second choice counts 1. After Class 4, we announce the top 3 people and the best team.</p>
    </aside>
  )
}

function NameForm({ v, act, busy, onDone }: { v: ClassView; act: Act; busy: boolean; onDone?: () => void }) {
  const [name, setName] = useState(v.me.name)
  return (
    <form onSubmit={async e => { e.preventDefault(); if (await act({ do: 'name', name })) onDone?.() }}>
      <label className="block text-sm font-semibold text-gray-700" htmlFor="my-name">Your name, as colleagues know you</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input id="my-name" value={name} maxLength={40} autoComplete="name" onChange={e => setName(e.target.value)} className={`${field} sm:flex-1`} />
        <button type="submit" disabled={busy || !name.trim()} className={btn('main')}>Save my name</button>
      </div>
    </form>
  )
}

function VoteTab({ v, act, busy }: { v: ClassView; act: Act; busy: boolean }) {
  const cls = CLASSES[v.k], unit = cls.unit.toLowerCase(), { me } = v
  const [pick, setPick] = useState(me.vote ?? { a: 0, b: 0 })
  const [rename, setRename] = useState(false)
  // a choice is dropped when its group is gone or has become your own
  const ok = (g: number) => (g && g <= v.groups.length && g !== me.group ? g : 0)
  const a = ok(pick.a), b = ok(pick.b)
  const same = !!me.vote && me.vote.a === a && me.vote.b === b
  const mine = v.groups.find(g => g.g === me.group)

  if (!me.known || rename) return <div className={card}><h2 className="mb-4 text-2xl font-bold">{rename ? 'Change your name' : 'Welcome'}</h2><NameForm v={v} act={act} busy={busy} onDone={() => setRename(false)} /></div>

  const who = !me.host && (
    <p className="mt-4 text-sm text-gray-600">You are <strong className="text-gray-900">{me.name}</strong>{mine ? <> in <strong className="text-gray-900">{mine.name}</strong></> : null}. <button type="button" onClick={() => setRename(true)} className="inline-flex min-h-11 items-center font-semibold text-[#2563eb] underline">Change my name</button></p>
  )

  if (v.phase === 'closed') return (
    <div className={card}>
      <h2 className="text-2xl font-bold">{cls.question}</h2>
      <p className="mt-2 text-gray-600">Voting is closed. Everyone in a winning {unit} gets the points.</p>
      <Podium v={v} />{who}
    </div>
  )

  const choosing = !me.host && (v.phase === 'setup' || !me.group)
  if (choosing) return (
    <div className={card}>
      <h2 className="text-2xl font-bold">{me.group ? `Your ${unit}` : `Choose your ${unit}`}</h2>
      <p className="mt-2 text-gray-600">{v.phase === 'open' ? `Voting is open. Choose your ${unit} first, then vote.` : me.group ? `You can still change it. ${cls.unit}s are fixed once voting opens.` : `Pick the ${unit} you work in today.`}</p>
      <ul className="mt-5 divide-y divide-gray-100 border-y border-gray-100">
        {v.groups.map(g => (
          <li key={g.g} className="flex items-center gap-4 py-3">
            <div className="min-w-0 flex-1"><p className="break-words font-semibold">{g.name}</p><p className="break-words text-sm text-gray-600">{g.members.join(', ') || 'Nobody yet'}</p></div>
            <button type="button" disabled={busy || g.g === me.group} aria-pressed={g.g === me.group} onClick={() => act({ do: 'join', g: g.g }, `You are in ${g.name}.`)} className={btn(g.g === me.group ? 'on' : 'plain')}>{g.g === me.group ? 'Joined' : 'Join'}</button>
          </li>
        ))}
      </ul>
      {who}
    </div>
  )

  if (v.phase === 'setup') return <div className={card}><h2 className="text-2xl font-bold">{cls.question}</h2><p className="mt-2 text-gray-600">Voting has not opened yet. Open it on the Host tab.</p></div>

  const set = (which: 'a' | 'b', g: number) => setPick(() => {
    const next = { a, b, [which]: (which === 'a' ? a : b) === g ? 0 : g }
    if (next.a && next.a === next.b) next[which === 'a' ? 'b' : 'a'] = 0
    return next
  })
  return (
    <div className={card}>
      <h2 className="text-2xl font-bold">{cls.question}</h2>
      <p className="mt-2 text-gray-600">Choose a first and a second choice. Nobody in class sees your vote, and the result shows at the end.</p>
      <ul className="mt-5 divide-y divide-gray-100 border-y border-gray-100">
        {v.groups.map(g => (
          <li key={g.g} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="min-w-0 flex-1"><p className="break-words font-semibold">{g.name}</p>{g.title && <p className="break-words text-sm text-gray-900">{g.title}</p>}<p className="break-words text-sm text-gray-600">{g.members.join(', ') || 'Nobody yet'}</p></div>
            {g.g === me.group ? <p className="text-sm text-gray-600 sm:flex sm:min-h-11 sm:items-center">Your {unit}: you can’t vote for it</p> : (
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button type="button" aria-pressed={a === g.g} aria-label={`First choice: ${g.name}`} onClick={() => set('a', g.g)} className={btn(a === g.g ? 'on' : 'plain')}>1st choice</button>
                <button type="button" aria-pressed={b === g.g} aria-label={`Second choice: ${g.name}`} onClick={() => set('b', g.g)} className={btn(b === g.g ? 'on' : 'plain')}>2nd choice</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="button" disabled={busy || !a || same} onClick={() => act({ do: 'vote', a, b }, 'Your vote is in.')} className={btn('main')}>{same ? 'Vote sent' : me.vote ? 'Change my vote' : 'Send my vote'}</button>
        <p className="text-sm text-gray-600">{same ? 'You can change it until voting closes.' : !a ? 'Pick a first choice to vote.' : !b ? 'You can add a second choice, or send it like this.' : 'Not sent yet.'}</p>
      </div>
      {who}
    </div>
  )
}

export function Podium({ v }: { v: ClassView }) {
  const top = v.res.filter(r => r.pts)
  if (!top.length) return <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-gray-700">Nobody voted, so there are no showcase points this time.</p>
  return (
    <ol className="mt-5 space-y-3">
      {top.map(r => {
        const g = v.groups.find(x => x.g === r.g)
        return (
          <li key={r.g} className={`grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-4 rounded-xl border p-4 ${r.place === 1 ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-white'}`}>
            <span className={`flex h-12 w-12 items-center sm:row-span-2 justify-center rounded-full text-sm font-bold ${PLACE[r.place]}`}>{['', '1st', '2nd', '3rd'][r.place]}</span>
            <div className="min-w-0"><p className="break-words text-lg font-bold">{g?.name}</p>{g?.title && <p className="break-words text-sm text-gray-900">{g.title}</p>}</div>
            <div className="text-right sm:row-span-2"><p className="text-xl font-bold tabular-nums text-[#2563eb]">+{r.pts}</p><p className="text-xs text-gray-600">{r.score} from votes</p></div>
            <p className="col-span-3 mt-2 break-words text-sm text-gray-600 sm:col-span-1 sm:col-start-2 sm:mt-0">{g?.members.join(', ')}</p>
          </li>
        )
      })}
    </ol>
  )
}

function Scores({ v }: { v: ClassView }) {
  const [all, setAll] = useState(false)
  const any = v.board.some(r => r.total)
  const rows = all ? v.board : v.board.filter((r, i) => i < 15 || r.me)
  return (
    <div className="min-w-0 space-y-6">
      {v.final && (v.final.people.length > 0 || v.final.teams.length > 0) && (
        <div className={card}>
          <h2 className="text-2xl font-bold">The winners</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="h-full rounded-xl border border-amber-300 bg-amber-50 p-4"><h3 className="font-bold">Top 3 people</h3><ol className="mt-2 space-y-1.5">{v.final.people.map(p => <li key={p.name} className="flex justify-between gap-3"><span className="min-w-0 break-words">{p.rank}. {p.name}</span><strong className="tabular-nums">{p.total}</strong></li>)}</ol></div>
            <div className="h-full rounded-xl border border-amber-300 bg-amber-50 p-4"><h3 className="font-bold">Best team of Class 4</h3>{v.final.teams.map(t => <div key={t.name} className="mt-2"><p className="break-words text-lg font-bold">{t.name}</p>{t.title && <p className="break-words text-sm">{t.title}</p>}<p className="break-words text-sm text-gray-700">{t.members.join(', ')}</p></div>)}{!v.final.teams.length && <p className="mt-2 text-sm">No votes yet.</p>}</div>
          </div>
        </div>
      )}
      <div className={card}>
        <h2 className="text-2xl font-bold">Scoreboard</h2>
        <p className="mt-2 text-gray-600">Everyone’s points over the {CLASS_NOS.length} classes.</p>
        {!v.board.length ? <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-gray-700">Nobody has joined yet. Names show here as people join.</p> : (
          <>
            <table className="mt-5 w-full border-collapse text-left">
              <thead><tr className="border-b border-gray-200 text-xs text-gray-600"><th scope="col" className="w-12 py-2 font-semibold">Place</th><th scope="col" className="py-2 pl-3 font-semibold">Name</th><th scope="col" className="hidden w-24 py-2 text-right font-semibold sm:table-cell">Asked</th><th scope="col" className="hidden w-24 py-2 text-right font-semibold sm:table-cell">Answered</th><th scope="col" className="hidden w-24 py-2 text-right font-semibold sm:table-cell">Showcase</th><th scope="col" className="w-20 py-2 pr-3 text-right font-semibold">Points</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.name}-${i}`} className={`border-b border-gray-100 ${r.me ? 'bg-mw-blue-50' : ''}`}>
                    <td className="py-3 align-top"><span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold tabular-nums ${any && r.total && r.rank <= 3 ? PLACE[r.rank] : 'text-gray-600'}`}>{any ? r.rank : '–'}</span></td>
                    <th scope="row" className="py-3 pl-3 font-semibold"><span className="break-words">{r.name}</span>{r.me && <span className="ml-2 text-xs font-bold text-[#2563eb]">You</span>}<span className="block text-xs font-normal text-gray-600 sm:hidden">Asked {r.asked} · Answered {r.answered} · Showcase {r.showcase}</span></th>
                    <td className="hidden py-3 text-right tabular-nums text-gray-700 sm:table-cell">{r.asked}</td><td className="hidden py-3 text-right tabular-nums text-gray-700 sm:table-cell">{r.answered}</td><td className="hidden py-3 text-right tabular-nums text-gray-700 sm:table-cell">{r.showcase}</td>
                    <td className="py-3 pr-3 text-right text-lg font-bold tabular-nums">{r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {v.board.length > 15 && <button type="button" onClick={() => setAll(!all)} className={`${btn('plain')} mt-4`}>{all ? 'Show the top 15' : `Show all ${v.board.length} people`}</button>}
          </>
        )}
      </div>
    </div>
  )
}
