'use client'

// The Audience tab's charts (Rif, 22 Dec 2026: "pie charts, bar charts, like Facebook ads").
// Every number counts this plan's own sites, so every number is real: digital or classic, kind of
// location, area, and how many sites reach each audience group. The Inventory API has no measured
// demographics yet; when it does, they get their own charts here, never mixed into these.

import { kindOf, type SiteKind } from '@/lib/inventory/typicalPersonas'
import type { AudienceGroup } from '@/lib/proposal/types'
import type { PublicSite } from '@/lib/inventory/types'

const KIND_LABEL: Record<SiteKind, string> = {
  road: 'Roadside', transit: 'Transit', mall: 'Malls and retail', office: 'Offices',
  campus: 'Campuses', travel: 'Airports', leisure: 'Leisure', local: 'Neighbourhood',
}
const COLORS = ['#2563eb', '#0f2a5c', '#60a5fa', '#0d9488', '#f59e0b', '#7c3aed', '#db2777', '#64748b']

type Part = { label: string; n: number; color: string }

function tally(values: string[]): Part[] {
  const m = new Map<string, number>()
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1)
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([label, n], i) => ({ label, n, color: COLORS[i % COLORS.length] }))
}

function Donut({ parts, total }: { parts: Part[]; total: number }) {
  const r = 52, c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg viewBox="0 0 140 140" className="h-32 w-32 flex-shrink-0" role="img" aria-label={parts.map(p => `${p.label}: ${p.n} of ${total} sites`).join(', ')}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#eef2f7" strokeWidth="22" />
      {parts.map(p => {
        const len = (p.n / total) * c
        const el = <circle key={p.label} cx="70" cy="70" r={r} fill="none" stroke={p.color} strokeWidth="22" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
        offset += len
        return el
      })}
      <text x="70" y="68" textAnchor="middle" className="fill-gray-900" style={{ fontSize: 26, fontWeight: 700 }}>{total}</text>
      <text x="70" y="88" textAnchor="middle" className="fill-gray-500" style={{ fontSize: 11 }}>{total === 1 ? 'site' : 'sites'}</text>
    </svg>
  )
}

function Legend({ parts, total }: { parts: Part[]; total: number }) {
  return (
    <ul className="w-full space-y-2 text-sm">
      {parts.map(p => (
        <li key={p.label} className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 text-gray-800"><span className="h-3 w-3 flex-shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden="true" /><span className="truncate">{p.label}</span></span>
          <span className="flex-shrink-0 tabular-nums text-gray-600">{p.n} <span className="text-gray-400">· {Math.round((p.n / total) * 100)}%</span></span>
        </li>
      ))}
    </ul>
  )
}

function Bars({ rows, total }: { rows: { label: string; n: number }[]; total: number }) {
  return (
    <ul className="space-y-3">
      {rows.map(r => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-gray-800">{r.label}</span>
            <span className="flex-shrink-0 tabular-nums text-gray-600">{r.n} of {total}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#eef2f7]" role="img" aria-label={`${r.label}: ${r.n} of ${total} sites`}>
            <div className="h-full rounded-full bg-[#2563eb]" style={{ width: `${Math.max(4, (r.n / total) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Card({ id, title, note, wide, children }: { id: string; title: string; note: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section className={`flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 ${wide ? 'md:col-span-2 xl:col-span-1' : ''}`} aria-labelledby={id}>
      <h3 id={id} className="font-bold text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-600">{note}</p>
      <div className="mt-5 flex-1">{children}</div>
    </section>
  )
}

export function AudienceCharts({ sites, audience }: { sites: PublicSite[]; audience: AudienceGroup[] }) {
  if (!sites.length) return null
  const total = sites.length
  const format = tally(sites.map(s => (s.digital || /digital/i.test(s.format ?? '') ? 'Digital' : 'Classic')))
  const kinds = tally(sites.map(s => KIND_LABEL[kindOf(s.venueType, s.displayFormat)]))
  const areas = tally(sites.map(s => s.areaName || s.cityName)).slice(0, 6)
  // One donut, split by whichever of format and kind of location actually varies in this plan.
  const pie = kinds.length > 1 ? { title: 'Kind of location', parts: kinds } : { title: 'Digital and classic', parts: format }

  return (
    <div className="mb-8 grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
      <Card id="chart-mix" title={pie.title} note={`The ${total} ${total === 1 ? 'site' : 'sites'} in this plan.`}>
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <Donut parts={pie.parts} total={total} />
          <Legend parts={pie.parts} total={total} />
        </div>
        {kinds.length > 1 && <p className="mt-4 text-xs text-gray-500">{format.map(f => `${f.n} ${f.label.toLowerCase()}`).join(' · ')}</p>}
      </Card>
      <Card id="chart-areas" title="Where the sites are" note="Sites per area.">
        <Bars rows={areas} total={total} />
      </Card>
      <Card id="chart-groups" wide title="Who the sites reach" note="How many sites reach each audience group.">
        <Bars rows={audience.map(g => ({ label: g.label, n: g.members.length }))} total={total} />
      </Card>
    </div>
  )
}
