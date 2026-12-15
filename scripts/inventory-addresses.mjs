// Full addresses for sites the API has none for (Rif, 14 Nov 2026: "full address
// has to be there"). About 2,200 real Malaysia sites have no address, or only
// "transit", "Malaysia" or a town; all have a map point. For those, ask
// OpenStreetMap's Nominatim what is at the point (reverse geocoding) and attach
// it to the record as `mapAddress`. The website shows it with the credit
// "© OpenStreetMap contributors" (ODbL); the staff dashboard marks it "address
// from map pin" so onboarding can confirm it. An API address, when it arrives,
// wins; a staff correction wins over both.
//
//   node scripts/inventory-addresses.mjs malaysia   look up the missing ones (by hand, never in a build)
//   node scripts/inventory-addresses.mjs malaysia --code   then save them to src/data/map-addresses-malaysia.json
//
// The staging build starts with no .inventory, so the saved addresses also live in the code
// (src/data/map-addresses-<country>.json, Rif 8 Dec 2026): OpenStreetMap's address parts per map
// point, only the fields lineOf and the state checks read. No prices, nothing from the API.
//   inventory-pull.mjs only attaches addresses already saved; it never calls OpenStreetMap.
//
// No key needed. Nominatim's usage policy: at most 1 request a second, an
// application User-Agent, results cached, and 4 requests a MINUTE for scripts run at
// regular intervals (read 30 Nov 2026). So: one at a time, 15 seconds apart. Answers are cached per point in
// .inventory/addresses-<country>.json, so a run only asks for new or moved points. Failures are retried
// after 30 days.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.cwd()
const OUT = process.env.INVENTORY_SNAPSHOT_DIR || path.join(ROOT, '.inventory')
const RETRY_DAYS = 30
// One-off backfills may use Nominatim's normal 1 request a second (Rif, 8 Dec 2026):
// INVENTORY_OSM_GAP_MS=1000. Never below that.
const GAP_MS = Math.max(1000, Number(process.env.INVENTORY_OSM_GAP_MS) || 15_000)
const AGENT = 'inventory-address-fill/1.0'

// Same rule as weakAddress in src/lib/inventory/normalize.ts: keep the two in sync.
const STREET = /\b(jalan|jln|lebuh(raya)?|lorong|persiaran|road|rd|street|st|avenue|highway|hwy|expressway|expy|link|elite|ah\d+|usj\s?\d+|lingkaran|km\s?\d|km\d|ft\s?\d|e\d+|mrr\s?\d|ldp|kesas|sprint|npe|duke|dash|smart|precinct|presint|ss\s?\d+|seksyen|section|taman|bandar|kampung|kg|plaza|mall|tower|menara|building|wisma|station|stesen|sentral|lrt|mrt|airport|near|@|no\.?\s?\d)/i
export const weakAddress = a => { const t = (a ?? '').trim(); return !t || (t.length < 40 && !STREET.test(t)) }

const pointOf = r => {
  const m = String(r.geoms?.[0] ?? '').match(/POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)/i)
  return m ? { lat: Number(m[2]), lng: Number(m[1]) } : null
}

const LANDMARK = /\b(mall|plaza|centre|center|city|square|sentral|station|stesen|terminal|airport|hospital|university|universiti|tower|menara|wisma|complex|kompleks|market|pasar|stadium|park)\b/i

/** Nominatim's parts as one address line: street, neighbourhood, postcode town, state. */
export function lineOf(a) {
  if (!a) return null
  const street = [a.house_number, a.road ?? a.pedestrian ?? a.highway].filter(Boolean).join(' ')
  // A named landmark only (a mall, station, hospital…): "KFC, Jalan…" would read as if the screen were in the shop.
  const near = [a.building, a.amenity, a.shop, a.tourism, a.railway, a.aeroway].find(n => n && LANDMARK.test(n) && !/\b(police|polis|bomba|fire|petrol|charging|supercharger|parking)\b/i.test(n)) ?? null
  const hood = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.residential ?? a.city_district ?? null
  const town = a.city ?? a.town ?? a.village ?? a.municipality ?? a.county ?? null
  const parts = [near, street, hood, [a.postcode, town].filter(Boolean).join(' '), a.state]
    .map(p => (p ?? '').trim()).filter(Boolean)
    .filter((p, i, all) => all.findIndex(q => q.toLowerCase() === p.toLowerCase()) === i)
  return parts.length >= 2 ? parts.join(', ') : null
}

const wait = ms => new Promise(res => setTimeout(res, ms))

const ISO_STATE = { 'MY-01': 'Johor', 'MY-02': 'Kedah', 'MY-03': 'Kelantan', 'MY-04': 'Melaka', 'MY-05': 'Negeri Sembilan', 'MY-06': 'Pahang', 'MY-07': 'Pulau Pinang', 'MY-08': 'Perak', 'MY-09': 'Perlis', 'MY-10': 'Selangor', 'MY-11': 'Trengganu', 'MY-12': 'Sabah', 'MY-13': 'Sarawak', 'MY-14': 'Kuala Lumpur', 'MY-15': 'Labuan', 'MY-16': 'Putrajaya' }
// Same spellings as stateKey in src/lib/inventory/addressCheck.ts.
const ALIASES = { penang: 'pulau pinang', terengganu: 'trengganu', malacca: 'melaka', 'wilayah persekutuan kuala lumpur': 'kuala lumpur', 'wilayah persekutuan putrajaya': 'putrajaya', 'wilayah persekutuan labuan': 'labuan' }
const stateKey = s => { const t = (s ?? '').trim().toLowerCase(); return ALIASES[t] ?? t }

const KEEP = ['house_number', 'road', 'pedestrian', 'highway', 'building', 'amenity', 'shop', 'tourism', 'railway', 'aeroway', 'suburb', 'neighbourhood', 'quarter', 'residential', 'city_district', 'city', 'town', 'village', 'municipality', 'county', 'state_district', 'province', 'region', 'postcode', 'state', 'ISO3166-2-lvl4']
// The parts that name places, attached to each record as `mapParts` for its city and area
// (src/lib/inventory/normalize.ts mapLevels; Dinesh's check, 8 Dec 2026). Place names only.
const PLACE_KEEP = ['suburb', 'quarter', 'city_district', 'city', 'town', 'village', 'municipality', 'county', 'state_district', 'province', 'region', 'state', 'ISO3166-2-lvl4']
const placeParts = p => (p ? Object.fromEntries(PLACE_KEEP.filter(f => p[f] != null).map(f => [f, p[f]])) : null)
const codeFile = slug => path.join(ROOT, 'src', 'data', `map-addresses-${slug}.json`)
const readJson = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {})

/** Saved answers: the copy in the code, then this machine's own (newer) ones on top. */
function savedAddresses(slug) {
  const inCode = Object.fromEntries(Object.entries(readJson(codeFile(slug))).map(([k, parts]) => [k, { parts }]))
  return { ...inCode, ...readJson(path.join(OUT, `addresses-${slug}.json`)) }
}

/** Writes the code copy from this machine's saved answers (the address fill's and the one-time pin lookup's). */
export function saveToCode(slug) {
  const all = { ...readJson(path.join(OUT, `pin-lookups-${slug}.json`)), ...savedAddresses(slug) }
  const out = {}
  for (const k of Object.keys(all).sort()) {
    const p = all[k]?.parts
    if (!p) continue
    out[k] = Object.fromEntries(KEEP.filter(f => p[f] != null).map(f => [f, p[f]]))
  }
  fs.writeFileSync(codeFile(slug), JSON.stringify(out).replace(/\},"/g, '},\n"') + '\n')
  return Object.keys(out).length
}

/** Attach saved map addresses; with `lookup`, first ask OpenStreetMap for the missing ones. Returns how many rows have one. */
export async function fillAddresses(slug, rows, { lookup = false, allPoints = false } = {}) {
  const file = path.join(OUT, `addresses-${slug}.json`)
  const cache = savedAddresses(slug)
  const keyOf = r => { const p = pointOf(r); return p ? `${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : null }
  // `allPoints`: every shown site's point, for its city and area (mapCities), not only weak addresses.
  const want = rows.filter(r => (allPoints || weakAddress(r.address)) && keyOf(r))
  const stale = e => !e || (!e.parts && Date.now() - Date.parse(e.checkedAt ?? 0) > RETRY_DAYS * 86_400_000)
  const missing = [...new Set(want.map(keyOf))].filter(k => stale(cache[k]))
  if (missing.length && !lookup) console.log(`  addresses: ${missing.length} map points without a saved address (look up separately: node scripts/inventory-addresses.mjs ${slug})`)
  const todo = lookup ? missing : []
  if (todo.length) console.log(`  addresses: looking up ${todo.length} map points on OpenStreetMap (one every ${GAP_MS / 1000} s, ~${Math.ceil(todo.length * GAP_MS / 60000)} min)…`)
  let done = 0
  for (const k of todo) {
    const [lat, lng] = k.split(',')
    const t = Date.now()
    try {
      const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`
      const res = await fetch(u, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(20_000) })
      if (res.status === 429 || res.status === 403) { console.error(`  addresses: OpenStreetMap said ${res.status}, stopping for today`); break }
      if (!res.ok) throw new Error(String(res.status))
      const j = await res.json()
      // The raw parts are cached, so the wording can change without asking OpenStreetMap again.
      cache[k] = { parts: j.address ?? null, checkedAt: new Date().toISOString() }
    } catch { /* network hiccup: try again next pull */ }
    if (++done % 10 === 0) { fs.writeFileSync(file, JSON.stringify(cache)); console.log(`  ${done} addresses looked up`) }
    await wait(Math.max(0, GAP_MS - (Date.now() - t)))
  }
  if (todo.length) fs.writeFileSync(file, JSON.stringify(cache))
  let found = 0
  for (const r of rows) r.mapParts = placeParts(cache[keyOf(r)]?.parts) ?? r.mapParts ?? null
  const wanted = new Set(want)
  for (const r of rows) {
    const e = wanted.has(r) ? cache[keyOf(r)] : null
    // Not where OpenStreetMap and the API put the pin in different states: the KL / Selangor
    // border is on hold (Rif, 3 Dec 2026), so no address that names the other state.
    const osm = ISO_STATE[e?.parts?.['ISO3166-2-lvl4'] ?? ''], api = r.resolved?.adminLevel1Name
    if (osm && api && stateKey(osm) !== stateKey(api)) { r.mapAddress = null; continue }
    r.mapAddress = e?.parts ? lineOf(e.parts) : null
    if (r.mapAddress) found++
  }
  return found
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const slug = (process.argv[2] ?? '').toLowerCase()
  if (process.argv.includes('--code')) { console.log(`${slug}: ${saveToCode(slug)} map addresses saved to src/data/map-addresses-${slug}.json`); process.exit(0) }
  const file = path.join(OUT, `${slug}.json`)
  if (!slug || !fs.existsSync(file)) { console.error('Usage: node scripts/inventory-addresses.mjs <country>  (pull the country first)'); process.exit(1) }
  const snap = JSON.parse(fs.readFileSync(file, 'utf8'))
  // --points <file>: only these records (ids of the sites the website shows), every one of their points.
  const pi = process.argv.indexOf('--points')
  const only = pi > 0 ? new Set(JSON.parse(fs.readFileSync(process.argv[pi + 1], 'utf8'))) : null
  const rows = only ? snap.records.filter(r => only.has(r.id)) : snap.records
  // --places: no lookups, only attach the place parts already saved (for every record).
  const placesOnly = process.argv.includes('--places')
  const n = await fillAddresses(slug, placesOnly ? snap.records : rows, { lookup: !placesOnly, allPoints: !!only })
  // Re-read before writing: a pull may have replaced the snapshot meanwhile.
  const now = JSON.parse(fs.readFileSync(file, 'utf8'))
  const byId = new Map((placesOnly ? snap.records : rows).map(r => [r.id, r]))
  for (const r of now.records) {
    const d = byId.get(r.id)
    r.mapAddress = d?.mapAddress ?? r.mapAddress ?? null
    r.mapParts = d?.mapParts ?? r.mapParts ?? null
  }
  fs.writeFileSync(file, JSON.stringify(now))
  console.log(`${slug}: ${n} sites have an address from the map pin`)
}
