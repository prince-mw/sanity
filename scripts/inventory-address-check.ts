// Which full addresses are in the wrong state for their map pin (see src/lib/inventory/addressCheck.ts).
//
//   npx tsx --tsconfig tsconfig.json scripts/inventory-address-check.ts malaysia
//
// By hand, never in a build or on a schedule. Asks OpenStreetMap only about sites whose
// address names another state than the API gives for the pin: one at a time, 4 a minute,
// answers saved, and it stops if OpenStreetMap refuses.
import fs from 'node:fs'
import path from 'node:path'
import { isPublishable, needsPhoto, addressState, weakAddress } from '../src/lib/inventory/normalize'
import { judge, osmState, pointKey, stateKey, type AddressVerdict } from '../src/lib/inventory/addressCheck'
import { PLACE_PLANS } from '../src/data/place-names'

const GAP_MS = 15_000
const country = (process.argv[2] ?? '').toLowerCase()
const OUT = process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory')
const read = <T,>(f: string, or: T): T => (fs.existsSync(path.join(OUT, f)) ? JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')) as T : or)

async function main() {
  const { lineOf } = await import('./inventory-addresses.mjs' as string) as { lineOf: (a: unknown) => string | null }
  const rules = PLACE_PLANS[country]?.address
  if (!rules) { console.error('Usage: inventory-address-check.ts <country>  (a country with address rules)'); process.exit(1) }
  const { records } = read<{ records: Parameters<typeof needsPhoto>[0][] }>(`${country}.json`, { records: [] })
  const saved = read<Record<string, { parts?: Record<string, string> | null }>>(`addresses-${country}.json`, {})
  const looked = read<Record<string, { parts: Record<string, string> | null }>>(`pin-lookups-${country}.json`, {})
  const sites = records.filter(r => isPublishable(r) && !needsPhoto(r) && !weakAddress(r.address) && pointKey(r)).filter(r => {
    const said = addressState(r.address, rules), pin = r.resolved?.adminLevel1Name
    return said && pin && stateKey(said) !== stateKey(pin)
  })
  const partsOf = (k: string) => saved[k]?.parts ?? looked[k]?.parts ?? null
  const todo = [...new Set(sites.map(r => pointKey(r)!))].filter(k => !partsOf(k))
  console.log(`${sites.length} addresses to check, ${todo.length} pins to look up (~${Math.ceil(todo.length / 4)} min)`)
  for (const [i, k] of todo.entries()) {
    const [lat, lon] = k.split(',')
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=en`, { headers: { 'User-Agent': 'inventory-address-fill/1.0' }, signal: AbortSignal.timeout(20_000) })
      if (res.status === 403 || res.status === 429) { console.error(`OpenStreetMap said ${res.status}: stopping`); break }
      if (res.ok) { looked[k] = { parts: ((await res.json()) as { address?: Record<string, string> }).address ?? null }; fs.writeFileSync(path.join(OUT, `pin-lookups-${country}.json`), JSON.stringify(looked)) }
    } catch { /* network hiccup: the next run asks again */ }
    if (i < todo.length - 1) await new Promise(r => setTimeout(r, GAP_MS))
  }
  const out: Record<string, AddressVerdict> = {}
  for (const r of sites) {
    const point = pointKey(r)!, parts = partsOf(point), state = osmState(country, parts), line = lineOf(parts)
    if (state) out[r.id] = { address: r.address!.trim(), point, state, line: line ?? '', ...judge(r, parts, state, rules) }
  }
  fs.writeFileSync(path.join('src', 'data', `address-check-${country}.json`), JSON.stringify(out))
  const v = Object.values(out)
  console.log(`checked ${v.length} of ${sites.length}; wrong state: ${v.filter(x => x.wrong).length}, replaced (the site's name backs the pin): ${v.filter(x => x.replace && x.line).length}`)
}
main()
