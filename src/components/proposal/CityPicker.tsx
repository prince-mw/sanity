'use client'

// One field for the cities of the chosen country (Rif, 17 Dec 2026: no wall of city buttons). Closed it reads like a
// select and shows what is chosen; open it is a list of tick boxes with "Whole of <country>" first.

import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

type City = { slug: string; name: string; available: boolean }
type Props = {
  countryName: string
  cities: City[]
  chosen: string[]
  countryWide: boolean
  onToggleCity: (slug: string) => void
  onCountryWide: (on: boolean) => void
}

export function CityPicker({ countryName, cities, chosen, countryWide, onToggleCity, onCountryWide }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  const names = cities.filter(c => chosen.includes(c.slug)).map(c => c.name)
  const summary = countryWide ? `Whole of ${countryName}` : names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2} more` : names.join(', ') || 'Choose cities'
  const row = 'mw-tap flex !justify-start min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-base text-gray-900 hover:bg-gray-50'
  const tick = 'h-5 w-5 flex-shrink-0 cursor-pointer appearance-auto accent-[#2563eb]'

  return (
    <div ref={box} className="relative mt-1">
      <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-left text-base text-gray-900 focus:border-mw-blue-500 focus:outline-none">
        <span className="truncate">{summary}</span>
        <ChevronDown className={`h-5 w-5 flex-shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-20 mt-1 rounded-xl border border-gray-200 bg-white shadow-lg">
          <div role="group" aria-label={`Cities in ${countryName}`} className="max-h-72 overflow-y-auto p-2">
            <label className={`${row} font-semibold`}>
              <input type="checkbox" className={tick} checked={countryWide} onChange={e => onCountryWide(e.target.checked)} />
              Whole of {countryName}
            </label>
            <div className="my-1 border-t border-gray-100" />
            {cities.map(c => (
              <label key={c.slug} className={`${row} ${countryWide ? 'opacity-50' : ''}`}>
                <input type="checkbox" className={tick} disabled={countryWide} checked={countryWide || chosen.includes(c.slug)} onChange={() => onToggleCity(c.slug)} />
                <span className="flex-1">{c.name}</span>
                {!c.available && <span className="text-sm text-gray-400">on request</span>}
              </label>
            ))}
          </div>
          <div className="flex justify-end border-t border-gray-100 p-2">
            <button type="button" onClick={() => setOpen(false)} className="mw-tap min-h-[44px] rounded-lg bg-[#2563eb] px-5 font-semibold text-white hover:bg-[#1d4ed8]">Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
