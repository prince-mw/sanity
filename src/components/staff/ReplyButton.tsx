'use client'

// "Reply" on the staff dashboard: a draft written from the request, edited here, then sent from
// info@ (or, until sending is switched on, opened in the person's own email app). Rif, 22 Dec 2026.

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { Mail, X } from 'lucide-react'

type Draft = { to: string; cc: string[]; replyTo: string; canSend: boolean; subject: string; body: string; ai: boolean; message: string }
const btn = 'mw-tap inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-semibold disabled:opacity-60'
const quiet = `${btn} border border-gray-300 bg-white text-[#2563eb] hover:border-[#2563eb]`
const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30'

export function ReplyButton({ kind, id, who, primary, compact = false }: { kind: 'lead' | 'proposal'; id: string; who: string; primary: boolean; compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => { setOpen(false); opener.current?.focus() }, [])
  return (<>
    <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label={`Reply to ${who}`}
      className={compact ? 'mw-tap mt-1.5 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#2563eb] hover:underline' : `${primary ? `${btn} bg-[#2563eb] text-white hover:bg-[#1d4ed8]` : quiet} w-full gap-2`}>
      <Mail className="h-4 w-4" aria-hidden="true" />Reply
    </button>
    {open && createPortal(<Editor kind={kind} id={id} who={who} onClose={close} />, document.body)}
  </>)
}

function Editor({ kind, id, who, onClose }: { kind: 'lead' | 'proposal'; id: string; who: string; onClose: () => void }) {
  const router = useRouter(), uid = useId()
  const box = useRef<HTMLDivElement>(null), text = useRef<HTMLTextAreaElement>(null)
  const [d, setD] = useState<Draft | null>(null)
  const [subject, setSubject] = useState(''), [body, setBody] = useState('')
  const [state, setState] = useState<'loading' | 'ready' | 'sending' | 'sent'>('loading')
  const [error, setError] = useState(''), [copied, setCopied] = useState(false), [leaving, setLeaving] = useState(false)
  const changed = !!d && (subject !== d.subject || body !== d.body)

  const load = useCallback(async () => {
    setState('loading'); setError('')
    const r = await fetch('/api/staff/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, id }) }).catch(() => null)
    const j = await r?.json().catch(() => null)
    if (!r?.ok || !j) { setError(j?.error ?? 'The draft could not be loaded. Check your connection and try again.'); setState('ready'); return }
    setD(j); setSubject(j.subject); setBody(j.body); setState('ready')
  }, [kind, id])
  useEffect(() => { void load() }, [load])

  // edited text is never lost to a stray click: closing asks once
  const leave = useCallback(() => { if (state === 'sending') return; if (changed && state !== 'sent') setLeaving(true); else onClose() }, [changed, state, onClose])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { leave(); return }
      if (e.key !== 'Tab') return
      const items = Array.from(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, textarea') ?? [])
      if (!items.length) return
      const at = items.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey ? at <= 0 : at === items.length - 1) { e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [leave])
  useEffect(() => {
    box.current?.focus()
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = was }
  }, [])

  // the box grows with the text, so a phone has one thing to scroll, not two
  useEffect(() => { const t = text.current; if (t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px` } }, [body, state])

  const send = async () => {
    setState('sending'); setError('')
    const r = await fetch('/api/staff/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, id, subject, body }) }).catch(() => null)
    const j = await r?.json().catch(() => null)
    if (!r?.ok) { setError(j?.error ?? 'The email was not sent. Check your connection and try again.'); setState('ready'); return }
    setState('sent'); router.refresh()
  }
  const copy = async () => { try { await navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setError('Copying is blocked in this browser. Select the text and copy it.') } }
  const mailto = d ? `mailto:${d.to}?${[d.cc.length && `cc=${d.cc.map(encodeURIComponent).join(',')}`, `subject=${encodeURIComponent(subject)}`, `body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`].filter(Boolean).join('&')}` : '#'
  const busy = state === 'loading' || state === 'sending'

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={e => { if (e.target === e.currentTarget) leave() }}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${uid}t`} className="flex max-h-[95dvh] w-full flex-col rounded-t-2xl bg-white text-gray-900 shadow-2xl focus:outline-none sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
          <h2 id={`${uid}t`} className="min-w-0 truncate text-lg font-bold">Reply to {who}</h2>
          <button type="button" onClick={leave} aria-label="Close" className="mw-tap -mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        {state === 'sent' ? (
          <div className="px-5 py-8" role="status">
            <p className="text-base font-semibold">Sent to {d?.to}</p>
            <p className="mt-1 text-sm text-gray-600">The status is now Replied. Their answer goes to {d?.replyTo}.</p>
            <button type="button" autoFocus onClick={onClose} className={`${btn} mt-5 bg-[#2563eb] text-white hover:bg-[#1d4ed8]`}>Done</button>
          </div>
        ) : (<>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" aria-busy={busy}>
            {state === 'loading' ? (
              <div role="status"><p className="text-sm text-gray-600">Writing a draft from the request…</p>
                <div aria-hidden="true" className="mt-4 animate-pulse space-y-3"><div className="h-4 w-2/3 rounded bg-gray-200" /><div className="h-11 rounded-lg bg-gray-100" /><div className="h-56 rounded-lg bg-gray-100" /></div></div>
            ) : !d ? null : (<>
              <dl className="space-y-1 text-sm">
                <div className="flex gap-2"><dt className="w-8 flex-shrink-0 text-gray-500">To</dt><dd className="min-w-0 break-words">{d.to}</dd></div>
                {d.cc.length > 0 && <div className="flex gap-2"><dt className="w-8 flex-shrink-0 text-gray-500">Cc</dt><dd className="min-w-0 break-words">{d.cc.map(c => <span key={c} className="mr-3 inline-block max-w-full break-words">{c}</span>)}</dd></div>}
              </dl>
              {d.message && <details className="mt-3 rounded-lg bg-gray-50 px-3 text-sm"><summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-[#2563eb]">What they wrote</summary><p className="whitespace-pre-line break-words pb-3 text-gray-800">{d.message}</p></details>}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="text-sm text-gray-600">{d.ai ? 'Drafted by AI from the request. Check it before you send.' : 'Standard text: the AI draft could not be written this time.'}</p>
                <button type="button" onClick={load} disabled={busy || changed} title={changed ? 'You have edited this draft' : undefined} className="mw-tap min-h-[44px] text-sm font-semibold text-[#2563eb] hover:underline disabled:text-gray-400 disabled:no-underline">Write another draft</button>
              </div>
              <label className="mt-4 block"><span className="text-sm font-semibold text-gray-700">Subject</span><input type="text" value={subject} onChange={e => setSubject(e.target.value)} disabled={busy} className={field} /></label>
              <label className="mt-4 block"><span className="text-sm font-semibold text-gray-700">Message</span><textarea ref={text} value={body} onChange={e => setBody(e.target.value)} disabled={busy} rows={8} className={`${field} resize-none overflow-hidden leading-relaxed`} /></label>
            </>)}
            {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          </div>
          <div className="border-t border-gray-200 px-5 py-4">
            {leaving ? (
              <div className="flex flex-wrap items-center gap-3" role="alert"><p className="w-full text-sm font-semibold sm:w-auto sm:flex-1">Close and lose your changes?</p>
                <button type="button" autoFocus onClick={() => setLeaving(false)} className={`${btn} flex-1 bg-[#2563eb] text-white sm:flex-none`}>Keep writing</button>
                <button type="button" onClick={onClose} className={`${quiet} flex-1 sm:flex-none`}>Close</button></div>
            ) : !d && state === 'ready' ? <button type="button" onClick={load} className={`${btn} bg-[#2563eb] text-white`}>Try again</button> : (
              <div className="flex flex-row-reverse gap-3 sm:justify-start">
                {d?.canSend ? <button type="button" onClick={send} disabled={busy || !subject.trim() || !body.trim()} className={`${btn} flex-1 bg-[#2563eb] text-white hover:bg-[#1d4ed8] sm:flex-none`}>{state === 'sending' ? 'Sending…' : 'Send'}</button>
                  : <a href={mailto} aria-disabled={busy} className={`${btn} flex-1 text-center bg-[#2563eb] text-white hover:bg-[#1d4ed8] sm:flex-none ${busy ? 'pointer-events-none opacity-60' : ''}`}>Open in email app</a>}
                <button type="button" onClick={copy} disabled={busy} className={`${quiet} flex-1 sm:flex-none`}><span aria-live="polite">{copied ? 'Copied' : 'Copy message'}</span></button>
              </div>
            )}
            {d && !d.canSend && !leaving && <p className="mt-3 text-xs text-gray-600">Set the status to Replied once you have sent it.</p>}
          </div>
        </>)}
      </div>
    </div>
  )
}
