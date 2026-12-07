// Writes src/data/pin-states-<country>.json (see src/lib/inventory/pinStates.ts).
//
//   npx tsx --tsconfig tsconfig.json scripts/inventory-pin-states.ts malaysia <earlier resolved-malaysia.json>
//
// By hand, never in a build. Asks nobody: it reads answers already saved in .inventory —
// the current pull, OpenStreetMap's answers for the pins (pin-lookups-<country>.json from a
// one-time lookup, and the address fill's addresses-<country>.json) — and an earlier pull's
// resolved-<country>.json. For each pin the current pull left without a state: when
// OpenStreetMap puts it in one of PIN_STATES and the API's earlier answer for the same pin
// agrees, it writes the API's earlier state, district and area. Disagreements are listed.
import fs from 'node:fs'
import path from 'node:path'
import { PIN_STATES, pointKey, type PinState } from '../src/lib/inventory/pinStates'

const ISO: Record<string, Record<string, string>> = {
  malaysia: { 'MY-01': 'Johor', 'MY-02': 'Kedah', 'MY-03': 'Kelantan', 'MY-04': 'Melaka', 'MY-05': 'Negeri Sembilan', 'MY-06': 'Pahang', 'MY-07': 'Pulau Pinang', 'MY-08': 'Perak', 'MY-09': 'Perlis', 'MY-10': 'Selangor', 'MY-11': 'Trengganu', 'MY-12': 'Sabah', 'MY-13': 'Sarawak', 'MY-14': 'Kuala Lumpur', 'MY-15': 'Labuan', 'MY-16': 'Putrajaya' },
}
// One spelling per state: the API has used both.
const ALIASES: Record<string, string> = { penang: 'pulau pinang', terengganu: 'trengganu' }
const stateKey = (s: string | null | undefined) => { const t = (s ?? '').trim().toLowerCase(); return ALIASES[t] ?? t }

const [country = '', earlierFile = ''] = process.argv.slice(2)
const DIR = process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory')
const read = (f: string) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {})
if (!PIN_STATES[country] || !ISO[country] || !fs.existsSync(earlierFile)) { console.error('Usage: inventory-pin-states.ts <country> <earlier resolved-<country>.json>'); process.exit(1) }

const { records = [] } = read(path.join(DIR, `${country}.json`))
const parts = { ...read(path.join(DIR, `addresses-${country}.json`)), ...read(path.join(DIR, `pin-lookups-${country}.json`)) }
const earlier = read(earlierFile)
const out: Record<string, PinState> = {}
let blank = 0, notAsked = 0, other = 0
const disagree: string[] = []
for (const r of records) {
  if (r.resolved?.adminLevel1Name?.trim() || !r.geoms?.length) continue
  const k = pointKey(r)
  if (!k || out[k]) continue
  blank++
  const osm = ISO[country][parts[k]?.parts?.['ISO3166-2-lvl4'] ?? '']
  if (!osm) { notAsked++; continue }
  if (!PIN_STATES[country].includes(osm)) { other++; continue }
  const e = earlier[k]
  if (!e?.adminLevel1Name || stateKey(e.adminLevel1Name) !== stateKey(osm)) { disagree.push(`${k}: OpenStreetMap ${osm}, API earlier ${e?.adminLevel1Name ?? 'nothing'} (${r.name})`); continue }
  out[k] = { adminLevel1Name: osm, adminLevel2Name: e.adminLevel2Name ?? null, adminLevel3Name: e.adminLevel3Name ?? null }
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(path.join('src', 'data', `pin-states-${country}.json`), JSON.stringify(sorted).replace(/\},/g, '},\n') + '\n')
console.log(`${blank} pins without a state from the API: ${Object.keys(out).length} written (${PIN_STATES[country].join(', ')}), ${disagree.length} left (the API's earlier answer disagrees), ${other} in other states (left), ${notAsked} never asked`)
for (const d of disagree) console.log('  ', d)
