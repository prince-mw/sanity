// Checks for the audiences a proposal shows (Rif, 22 Dec 2026: every proposal's Audience tab must be
// right). No test runner in this repo, so run directly:
//   npx -y tsx src/lib/inventory/audience.check.ts
// With the local inventory pulls (.inventory/<country>.json, git-ignored) it also runs every site
// with a photo through the sorting and prints how many changed kind, with examples to read.

import { existsSync, readFileSync } from 'node:fs'
import { kindOf, kindOfSite, typicalPersonas, type SiteKind } from './typicalPersonas'
import type { PublicSite } from './types'

let bad = 0
const check = (ok: boolean, m: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) bad++ }

const site = (name: string, venueType: string | null = null, description: string | null = null, displayFormat: string | null = null) =>
  ({ name, venueType, displayFormat, description, areaName: 'Area', cityName: 'City' }) as unknown as PublicSite

const cases: [string, string | null, SiteKind][] = [
  ['KLIA - KM A1.1, Selangor', 'Outdoor', 'road'],
  ['Jewel Changi Airport #B1-K206', null, 'travel'],
  ['Federal Highway - Sheraton Hotel', 'Outdoor', 'road'],
  ['Kluang Mall', 'Outdoor', 'mall'],
  ['MYDIN PELANGI INDAH KIOSK', null, 'mall'],
  ['HDB Network-Rivervale100', null, 'local'],
  ['1UE Block A (near MRT Station)', 'Outdoor', 'road'],
  ['DI PARAPET JAMBATAN JALAN SUNGAI UJONG, BERHAMPIRAN PASARAYA TESCO', 'Outdoor', 'road'],
  ['NSE - KM 112.4 (SB off-side), Pagoh I/C to Yong Peng Utara I/C', 'Outdoor', 'road'],
  ['Highlands Coffee Nguyen Hue', null, 'leisure'],
  ['Any name', 'Lobby', 'local'],
  ['Mall screen named like a road', 'Concourse', 'mall'],
]
for (const [name, venue, want] of cases) check(kindOfSite(site(name, venue)) === want, `${name} (${venue ?? 'no venue'}) → ${want}`)

// Every kind has audiences, so no site can leave the Audience tab empty.
for (const k of ['road', 'transit', 'mall', 'office', 'campus', 'travel', 'leisure', 'local'] as SiteKind[]) {
  const s = site(k === 'travel' ? 'Airport hall' : 'x', { road: 'Outdoor', transit: 'Transit', mall: 'Mall', office: 'Office', campus: 'College', travel: null, leisure: 'Cinema', local: 'Clinic' }[k])
  check(kindOfSite(s) === k && typicalPersonas(s).length > 0, `${k}: has audiences`)
}

// The real pulls, when this machine has them.
for (const country of ['malaysia', 'singapore', 'indonesia', 'thailand', 'philippines', 'vietnam']) {
  const file = `.inventory/${country}.json`
  if (!existsSync(file)) continue
  const raw = JSON.parse(readFileSync(file, 'utf8'))
  const recs: any[] = Array.isArray(raw) ? raw : raw.sites ?? raw.records ?? Object.values(raw)[0]
  const live = recs.filter(r => r.thumbnailUrl)
  const moved = new Map<string, string[]>()
  let empty = 0
  for (const r of live) {
    const venueType = (r.venueTaxonomyName ?? r.venues?.filter((v: any) => v.name).at(-1)?.name ?? null)?.split('>').pop()?.trim() || null
    const s = site(String(r.name ?? ''), venueType, r.description ?? null, r.displayFormatName ?? null)
    const before = kindOf(venueType, r.displayFormatName ?? null), after = kindOfSite(s)
    if (typicalPersonas(s).length === 0) empty++
    if (before !== after) { const k = `${before} → ${after}`; moved.set(k, [...(moved.get(k) ?? []), s.name]) }
  }
  const changed = [...moved.values()].reduce((a, b) => a + b.length, 0)
  console.log(`\n${country}: ${live.length} sites with a photo, ${changed} change kind`)
  for (const [k, names] of [...moved.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${k}: ${names.length}  e.g. ${names.slice(0, 4).join(' | ')}`)
  check(empty === 0, `${country}: every site has at least one audience group`)
}

if (bad) { console.log(`\n${bad} failed`); process.exit(1) }
console.log('\nall passed')
