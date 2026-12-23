'use client'

// The Host tab: Rif and Dinesh run the class from here. The server checks every action again.

import { useState } from 'react'
import { CLASSES, CLASS_NOS, MAX_GROUPS, TALK, type ClassView, type HostPerson } from '@/lib/class/points'
import type { Act } from './ClassPoints'
import { btn, card, field, select } from './ui'

export function HostPanel({ v, act, busy }: { v: ClassView; act: Act; busy: boolean }) {
  const [find, setFind] = useState('')
  const [guest, setGuest] = useState('')
  const people = v.host?.people ?? [], labels = v.host?.labels ?? {}
  const cls = CLASSES[v.k], unit = cls.unit.toLowerCase()
  const shown = people.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase()))
  const noGroup = people.filter(p => !p.group).length
  const waiting = people.filter(p => p.group && !p.voted).map(p => p.name)

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className={`${card} flex h-full flex-col`}>
          <h2 className="text-xl font-bold">Today’s class</h2>
          <div role="group" aria-label="Class" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CLASS_NOS.map(k => <button key={k} type="button" disabled={busy} aria-pressed={k === v.k} onClick={() => k !== v.k && act({ do: 'class', to: k }, `Everyone now sees Class ${k}.`)} className={btn(k === v.k ? 'on' : 'plain')}>Class {k}</button>)}
          </div>
          <p className="mt-4 text-sm text-gray-600">Everyone’s page follows this. Points from the other classes stay on the scoreboard.</p>
        </div>
        <div className={`${card} flex h-full flex-col`}>
          <h2 className="text-xl font-bold">Voting: {{ setup: 'not open yet', open: 'open', closed: 'closed' }[v.phase]}</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {v.phase === 'setup' && <button type="button" disabled={busy} onClick={() => act({ do: 'open' }, 'Voting is open.')} className={btn('main')}>Open voting</button>}
            {v.phase === 'open' && <button type="button" disabled={busy} onClick={() => act({ do: 'close' }, 'Voting is closed. The result is on the Vote tab.')} className={btn('main')}>Close voting and show the result</button>}
            {v.phase === 'closed' && <button type="button" disabled={busy} onClick={() => act({ do: 'open' }, 'Voting is open again.')} className={btn('plain')}>Open voting again</button>}
            {v.phase !== 'setup' && <p className="text-sm font-semibold tabular-nums">{v.voted} of {v.voters} voted</p>}
          </div>
          <p className="mt-4 break-words text-sm text-gray-600">
            {v.phase === 'setup' ? (noGroup ? `${noGroup} ${noGroup === 1 ? 'person has' : 'people have'} no ${unit} yet.` : `${cls.unit}s are fixed for everyone once you open it.`)
              : v.phase === 'open' ? (waiting.length ? `Still to vote: ${waiting.slice(0, 8).join(', ')}${waiting.length > 8 ? ` and ${waiting.length - 8} more` : ''}.` : `Everyone in a ${unit} has voted.`)
              : 'Opening it again hides the result and keeps the votes. Close it again to recount.'}
          </p>
        </div>
      </div>

      <div className={card}>
        <h2 className="text-xl font-bold">People and points</h2>
        <p className="mt-2 text-sm text-gray-600">Each question asked or answered gives {TALK} points, right or wrong. Use − to take a mistake back.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="block text-sm font-semibold text-gray-700">Find a person
            <input type="search" value={find} onChange={e => setFind(e.target.value)} className={`${field} mt-1 font-normal`} />
          </label>
          <form onSubmit={async e => { e.preventDefault(); if (await act({ do: 'add', name: guest }, `${guest.trim()} is on the list.`)) setGuest('') }}>
            <label htmlFor="guest" className="block text-sm font-semibold text-gray-700">Add someone who can’t sign in</label>
            <div className="mt-1 flex gap-2"><input id="guest" value={guest} maxLength={40} onChange={e => setGuest(e.target.value)} className={field} /><button type="submit" disabled={busy || !guest.trim()} className={btn('plain')}>Add</button></div>
          </form>
        </div>
        {!people.length ? <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-gray-700">Nobody here yet. People show up once they sign in and save their name.</p>
          : !shown.length ? <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-gray-700">Nobody called “{find.trim()}”.</p>
          : <ul className="mt-5 divide-y divide-gray-100 border-y border-gray-100">{shown.map(p => <PersonRow key={p.id} p={p} v={v} act={act} busy={busy} />)}</ul>}
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{cls.unit}s</h2>
          {v.phase === 'setup' && (
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`One ${unit} fewer`} disabled={busy || v.groups.length <= 2} onClick={() => act({ do: 'groups', n: v.groups.length - 1 })} className={`${btn('plain')} w-11 !px-0`}>−</button>
              <span className="min-w-[5.5rem] text-center text-sm font-semibold tabular-nums">{v.groups.length} {unit}s</span>
              <button type="button" aria-label={`One ${unit} more`} disabled={busy || v.groups.length >= MAX_GROUPS} onClick={() => act({ do: 'groups', n: v.groups.length + 1 })} className={`${btn('plain')} w-11 !px-0`}>+</button>
            </div>
          )}
        </div>
        <p className="mt-2 text-sm text-gray-600">Names and showcase titles are optional. They save when you leave the box.</p>
        <ul className="mt-4 divide-y divide-gray-100 border-y border-gray-100">
          {v.groups.map(g => <GroupRow key={`${v.k}-${g.g}`} g={g.g} unit={cls.unit} members={g.members} label={labels[`g${g.g}`] ?? {}} act={act} />)}
        </ul>
      </div>

      {!v.live && (
        <div className={`${card} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
          <div><h2 className="text-xl font-bold">Practice scores</h2><p className="mt-1 text-sm text-gray-600">These scores belong to this test website. The real website starts empty.</p></div>
          <button type="button" disabled={busy} onClick={() => { if (window.confirm('Clear every name, vote and point on this test website?')) void act({ do: 'clear', k: v.k }, 'The practice scores are cleared.') }} className={btn('plain')}>Clear practice scores</button>
        </div>
      )}
    </div>
  )
}

function GroupRow({ g, unit, members, label, act }: { g: number; unit: string; members: string[]; label: { name?: string; title?: string }; act: Act }) {
  const [d, setD] = useState<{ name?: string; title?: string }>({})
  const name = d.name ?? label.name ?? '', title = d.title ?? label.title ?? ''
  const save = async () => { if (name.trim() === (label.name ?? '') && title.trim() === (label.title ?? '')) { setD({}); return } if (await act({ do: 'label', g, name, title }, 'Saved.')) setD({}) }
  return (
    <li className="grid gap-3 py-4 md:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1fr)] md:items-center">
      <input aria-label={`Name of ${unit} ${g}`} value={name} maxLength={40} placeholder={`${unit} ${g}`} onChange={e => setD(x => ({ ...x, name: e.target.value }))} onBlur={save} className={field} />
      <input aria-label={`What ${unit} ${g} is showing`} value={title} maxLength={80} placeholder="What they are showing" onChange={e => setD(x => ({ ...x, title: e.target.value }))} onBlur={save} className={field} />
      <p className="min-w-0 break-words text-sm text-gray-600">{members.length ? `${members.length}: ${members.join(', ')}` : 'Nobody yet'}</p>
    </li>
  )
}

function Counter({ label, n, who, busy, onChange }: { label: string; n: number; who: string; busy: boolean; onChange: (d: 1 | -1) => void }) {
  return (
    <div role="group" aria-label={`${label}, ${who}`} className="flex items-center gap-1">
      <button type="button" disabled={busy || n < 1} aria-label={`Take back one: ${label}, ${who}`} onClick={() => onChange(-1)} className={`${btn('plain')} w-11 !px-0`}>−</button>
      <span className="w-20 text-center text-sm"><strong className="block text-base tabular-nums">{n}</strong><span className="text-xs text-gray-600">{label}</span></span>
      <button type="button" disabled={busy} aria-label={`Add ${TALK} points: ${label}, ${who}`} onClick={() => onChange(1)} className={`${btn('plain')} w-11 !px-0`}>+{TALK}</button>
    </div>
  )
}

function PersonRow({ p, v, act, busy }: { p: HostPerson; v: ClassView; act: Act; busy: boolean }) {
  const [a, setA] = useState<number | null>(null)
  const first = a ?? p.vote?.a ?? 0
  const pt = (why: 'q' | 'a', d: 1 | -1) => act({ do: 'point', id: p.id, why, d }, d === 1 ? `+${TALK} for ${p.name}` : `Taken back from ${p.name}`)
  const options = v.groups.filter(g => g.g !== p.group)
  return (
    <li className="py-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem] md:items-center lg:grid-cols-[minmax(0,1fr)_13rem_auto_auto] lg:items-center lg:gap-6">
        <p className="min-w-0 break-words font-semibold">{p.name}{v.phase === 'open' && <span className={`ml-2 text-xs font-semibold ${p.voted ? 'text-emerald-700' : 'text-gray-600'}`}>{p.voted ? 'Voted' : 'Not voted'}</span>}</p>
        <select aria-label={`${CLASSES[v.k].unit} of ${p.name}`} value={p.group} disabled={busy} onChange={e => act({ do: 'move', id: p.id, g: Number(e.target.value) }, `${p.name} moved.`)} className={select}>
          <option value={0}>No {CLASSES[v.k].unit.toLowerCase()} yet</option>{v.groups.map(g => <option key={g.g} value={g.g}>{g.name}</option>)}
        </select>
        <div className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-2 lg:contents"><Counter label="Asked" n={p.asked} who={p.name} busy={busy} onChange={d => pt('q', d)} /><Counter label="Answered" n={p.answered} who={p.name} busy={busy} onChange={d => pt('a', d)} /></div>
      </div>
      {p.guest && (
        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,13rem)_minmax(0,13rem)_auto] sm:items-center">
          {v.phase === 'open' && <>
            <select aria-label={`First choice of ${p.name}`} value={first} disabled={busy} onChange={e => { const n = Number(e.target.value); setA(n); if (n) void act({ do: 'guest-vote', id: p.id, a: n, b: p.vote?.b === n ? 0 : p.vote?.b ?? 0 }, `Vote saved for ${p.name}.`) }} className={select}><option value={0}>First choice</option>{options.map(g => <option key={g.g} value={g.g}>1st: {g.name}</option>)}</select>
            <select aria-label={`Second choice of ${p.name}`} value={p.vote?.b ?? 0} disabled={busy || !first} onChange={e => act({ do: 'guest-vote', id: p.id, a: first, b: Number(e.target.value) }, `Vote saved for ${p.name}.`)} className={select}><option value={0}>Second choice</option>{options.filter(g => g.g !== first).map(g => <option key={g.g} value={g.g}>2nd: {g.name}</option>)}</select>
          </>}
          <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Remove ${p.name} and their points?`)) void act({ do: 'remove', id: p.id }, `${p.name} is removed.`) }} className={`${btn('plain')} sm:justify-self-start`}>Remove {p.name.split(' ')[0]}</button>
        </div>
      )}
    </li>
  )
}
