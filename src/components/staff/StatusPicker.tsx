'use client'

// One select per item: New / Replied / Deal / Not a lead. Saves at once and
// shows who set it (Rif, 18 Dec 2026).

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const OPTIONS = [['new', 'New'], ['replied', 'Replied'], ['deal', 'Deal'], ['not-lead', 'Not a lead']] as const
const TONE: Record<string, string> = { new: 'border-amber-300 bg-amber-50', replied: 'border-blue-300 bg-mw-blue-50', deal: 'border-emerald-300 bg-emerald-50', 'not-lead': 'border-gray-300 bg-gray-50' }

export function StatusPicker({ kind, id, status, by, at, label, caption = true }: { kind: 'lead' | 'proposal'; id: string; status: string; by?: string; at?: string; label: string; caption?: boolean }) {
  const router = useRouter()
  const [value, setValue] = useState(status)
  const setBy = by && at ? `${by}, ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''
  const [who, setWho] = useState(setBy)
  // sending a reply changes the status from outside this control
  useEffect(() => { setValue(status); setWho(setBy) }, [status, setBy])
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle')
  const [problem, setProblem] = useState('')
  const save = async (next: string) => {
    const prev = value
    setValue(next); setState('saving')
    const r = await fetch('/api/staff/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, id, status: next }) }).catch(() => null)
    if (!r?.ok) { setProblem(await r?.json().then(j => j.error).catch(() => '') ?? ''); setValue(prev); setState('error'); return }
    const j = await r.json()
    setWho(`${j.statusBy}, ${new Date(j.statusAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`)
    setState('idle'); router.refresh()
  }
  return (
    <div>
      {caption && <span className="mb-1 block text-xs font-semibold text-gray-600">Follow-up</span>}
      <span className="relative block">
      <select aria-label={`Status of ${label}`} value={value} disabled={state === 'saving'} onChange={e => save(e.target.value)}
        className={`mw-tap h-11 w-full appearance-none rounded-lg border pl-3 pr-9 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 ${TONE[value] ?? ''}`}>
        {OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600"><path fill="currentColor" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" /></svg>
      </span>
      <p className="mt-1 text-xs empty:hidden text-gray-500" aria-live="polite">
        {state === 'saving' ? 'Saving…' : state === 'error' ? <span className="text-red-600">{problem || 'Not saved. Try again.'}</span> : who && value !== 'new' ? `Set by ${who}` : ''}
      </p>
    </div>
  )
}
