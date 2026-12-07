// States for map pins the API gave none (Rif, 3 Dec 2026: "Penang/Terengganu only").
//
//   npx tsx --tsconfig tsconfig.json scripts/inventory-pin-states.ts malaysia <earlier resolved-malaysia.json>
//
// By hand, never in a build. Asks nobody: it reads answers already saved. For each pin in the
// current pull with no state from the API, it takes OpenStreetMap's state for the pin
// (pin-lookups-<country>.json / addresses-<country>.json) and, when that is one of
// PIN_STATES and the API's own earlier answer for the same pin agrees, writes the API's
// earlier state, district and area to .inventory/pin-states-<country>.json. The website
// reads that file (addressCheck.ts withPinState). Pins where the two disagree are listed and
// left alone.
import fs from 'node:fs'
import path from 'node:path'
import { PIN_STATES, osmState, pointKey, stateKey, type PinState } from '../src/lib/inventory/addressCheck'

const [country = '', earlierFile = ''] = process.argv.slice(2)
const OUT = process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory')
const read = (f: string) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {})
if (!PIN_STATES[country] || !fs.existsSync(earlierFile)) { console.error('Usage: inventory-pin-states.ts <country> <earlier resolved-<country>.json>'); process.exit(1) }

const { records = [] } = read(path.join(OUT, `${country}.json`))
const parts = { ...read(path.join(OUT, `addresses-${country}.json`)), ...read(path.join(OUT, `pin-lookups-${country}.json`)) }
const earlier = read(earlierFile)
const out: Record<string, PinState> = {}
let noState = 0, noOsm = 0, other = 0
const disagree: string[] = []
for (const r of records) {
  if (r.resolved?.adminLevel1Name?.trim() || !r.geoms?.length) continue
  const k = pointKey(r)
  if (!k || out[k]) continue
  noState++
  const osm = osmState(country, parts[k]?.parts)
  if (!osm) { noOsm++; continue }
  if (!PIN_STATES[country].includes(osm)) { other++; continue }
  const e = earlier[k]
  if (!e?.adminLevel1Name || stateKey(e.adminLevel1Name) !== stateKey(osm)) { disagree.push(`${k} OpenStreetMap ${osm}, API earlier ${e?.adminLevel1Name ?? 'nothing'} (${r.name})`); continue }
  out[k] = { adminLevel1Name: osm, adminLevel2Name: e.adminLevel2Name ?? null, adminLevel3Name: e.adminLevel3Name ?? null }
}
fs.writeFileSync(path.join(OUT, `pin-states-${country}.json`), JSON.stringify(out))
console.log(`${noState} pins without a state from the API: ${Object.keys(out).length} filled (${PIN_STATES[country].join(', ')}), ${disagree.length} left (API's earlier answer disagrees), ${other} in other states (left), ${noOsm} never looked up`)
for (const d of disagree) console.log('  ', d)
