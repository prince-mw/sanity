'use client'

// Add or remove the made-up test submissions (staging and preview only).
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function SampleButtons({ count }: { count: number }) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (action: 'add' | 'remove') => {
    setBusy(true); setMsg('')
    const r = await fetch('/api/staff/samples', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) }).catch(() => null)
    const j = r ? await r.json().catch(() => ({})) : {}
    setBusy(false)
    if (!r?.ok) { setMsg(j.error ?? 'That did not work. Try again.'); return }
    setMsg(action === 'add' ? `Added ${j.added} sample items.` : `Removed ${j.removed} sample items.`)
    router.refresh()
  }
  const btn = 'mw-tap inline-flex min-h-[40px] items-center rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 hover:border-[#2563eb] disabled:opacity-50'
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-3 text-xs text-gray-600">
      <span className="mr-auto">Testing only (never on movingwalls.com): {count ? `${count} sample items are showing, marked “Sample”.` : 'add made-up items for every market to try the dashboard.'}</span>
      <button type="button" disabled={busy} onClick={() => run('add')} className={btn}>{count ? 'Reset sample data' : 'Add sample data'}</button>
      {count > 0 && <button type="button" disabled={busy} onClick={() => run('remove')} className={btn}>Remove sample data</button>}
      {msg && <span className="w-full text-gray-700" aria-live="polite">{msg}</span>}
    </div>
  )
}
