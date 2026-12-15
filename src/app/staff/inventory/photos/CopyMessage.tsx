'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

/** Copies the follow-up message. Shows the text too, so it can still be copied by hand. */
export function CopyMessage({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const copy = async () => {
    const late = new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 1500))
    let ok = false
    try { await Promise.race([navigator.clipboard.writeText(text), late]); ok = true } catch {
      // Blocked or never answered: the older way.
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'
      document.body.appendChild(t); t.select()
      try { ok = document.execCommand('copy') } catch { ok = false }
      t.remove()
    }
    setState(ok ? 'done' : 'failed'); if (ok) setTimeout(() => setState('idle'), 4000)
  }
  return (
    <div>
      <p className="max-w-[75ch] whitespace-pre-line break-words rounded-xl bg-gray-50 p-4 text-sm leading-relaxed text-gray-700 ring-1 ring-gray-200">{text}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-[#2563eb] px-5 text-sm font-semibold text-[#2563eb] hover:bg-mw-blue-50">
          {state === 'done' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{state === 'done' ? 'Copied' : 'Copy message'}
        </button>
        <span role="status" className="text-sm text-gray-600">{state === 'done' ? 'Ready to paste.' : state === 'failed' ? 'Copying is blocked in this browser. Select the text above instead.' : ''}</span>
      </div>
    </div>
  )
}
