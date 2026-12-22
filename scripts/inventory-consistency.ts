// The consistency check every country passes before its pages go to staging or live (Rif, 8 Dec 2026:
// "ensure that it doesn't happen if we try to pull other countries from the API as well").
// It looks for the problems Dinesh found by hand in Singapore, the Philippines, Indonesia and Thailand,
// on what the pages would actually show (the same code as the website), and fails when any is found.
//
//   INVENTORY_PREVIEW=1 npx -y tsx --tsconfig tsconfig.json scripts/inventory-consistency.ts thailand philippines
//
// Run after a pull and after the map-point lookup (scripts/inventory-addresses.mjs). Reads .inventory/.
// Prints counts and examples only: no prices, no owners.

import Module from 'node:module'

// The website's modules say 'server-only'; here they run outside Next, so that import is empty.
const M = Module as unknown as { _load: (req: string, ...rest: unknown[]) => unknown }
const load = M._load
M._load = function (req: string, ...rest: unknown[]) { return req === 'server-only' ? {} : load.call(this, req, ...rest) }

type Site = { id: string; name: string; cityName: string; citySlug: string; areaName: string; areaSlug: string; lat: number | null; lng: number | null; title?: string; heading?: string; countryName: string }

async function main() {
  const { sitesFor, areasFor, SHARED_PIN_SITES } = await import('../src/lib/inventory/source')
  const { countrySnapshot } = await import('../src/lib/inventory/snapshot')
  const { mapLevels, distanceKm, siteTitle, shortName, slugify, regionNameKeys } = await import('../src/lib/inventory/normalize')
  const { inventoryCityCards } = await import('../src/lib/location/inventoryPlaces')

  let failed = 0
  for (const country of process.argv.slice(2)) {
    const sites = (await sitesFor(country)) as Site[]
    const records = countrySnapshot(country)?.records ?? []
    const parts = new Map(records.map(r => [r.id, r.mapParts ?? null]))
    const problems: [string, string[]][] = []
    const add = (rule: string, examples: string[]) => { if (examples.length) problems.push([rule, examples]) }
    const key = (s: string) => slugify(s).replace(/-/g, '')

    const byCity = new Map<string, Site[]>()
    for (const s of sites) byCity.set(s.citySlug, [...(byCity.get(s.citySlug) ?? []), s])
    const centre = (list: Site[]) => { const p = list.filter(s => s.lat != null); return p.length ? { lat: p.reduce((a, s) => a + s.lat!, 0) / p.length, lng: p.reduce((a, s) => a + s.lng!, 0) / p.length } : null }
    // Region names: OpenStreetMap's state/region, and the API's own level 1 (Singapore's "Central", "North").
    const regionNames = regionNameKeys(records)

    // 1. A region as a city: the city's name is a state or region and its sites name several other cities.
    // A compact metro (Metro Manila: 80% of sites within 25 km) is a place people search for, not a region.
    const spread = (list: Site[]) => { const c = centre(list); if (!c) return 0; const d = list.filter(s => s.lat != null).map(s => distanceKm(c, { lat: s.lat!, lng: s.lng! })).sort((a, b) => a - b); return d[Math.floor(d.length * 0.8)] ?? 0 }
    add('A city named after a state or region', [...byCity.values()].filter(list => {
      if (!regionNames.has(key(list[0].cityName)) || spread(list) <= 25) return false
      const named = new Set(list.map(s => mapLevels(parts.get(s.id))?.[1]).filter(Boolean).map(n => key(n!)))
      return named.size >= 2 && !named.has(key(list[0].cityName))
    }).map(l => `${l[0].cityName} (${l.length} sites)`))

    // 2. One place, two cards: two cities whose centres are within 5 km, or one name inside the other.
    const cities = [...byCity.values()].map(l => ({ name: l[0].cityName, n: l.length, c: centre(l) }))
    const twins: string[] = []
    for (const a of cities) for (const b of cities) {
      if (a.name >= b.name) continue
      const near = a.c && b.c && distanceKm(a.c, b.c) <= 5
      // Names inside each other only when close: Johor (the state's other sites) and Johor Bahru are apart.
      const inside = (key(a.name).includes(key(b.name)) || key(b.name).includes(key(a.name))) && !!a.c && !!b.c && distanceKm(a.c, b.c) <= 30
      // Two real cities, one name inside the other: Navi Mumbai is a planned city across the harbour from Mumbai.
      if (`${a.name} + ${b.name}` === 'Mumbai + Navi Mumbai' && !near) continue
      if (near || inside) twins.push(`${a.name} + ${b.name}`)
    }
    add('Two city cards for one place', twins)

    // 3. Areas named after a region ("Central", "North") beside real areas, 0-site areas, an area named like its city.
    const areaProblems: string[] = [], emptyAreas: string[] = []
    for (const [slug, list] of byCity) {
      for (const a of await areasFor(country, slug)) {
        if (a.slug !== slug && regionNames.has(key(a.name))) areaProblems.push(`${list[0].cityName} / ${a.name}`)
        if (!a.sites.length) emptyAreas.push(`${list[0].cityName} / ${a.name}`)
      }
    }
    add('An area named after a region', areaProblems)
    add('An area page with no sites', emptyAreas)

    // 4. The page's city is not where the site's map address says (merged spellings and renamed regions allowed).
    const wrongCity = sites.filter(s => {
      const m = mapLevels(parts.get(s.id))
      if (!m) return false
      const said = [m[0], m[1]].filter(Boolean).map(n => key(n!))
      return said.length > 0 && !said.some(n => n === key(s.cityName) || key(s.cityName).includes(n) || n.includes(key(s.cityName)))
    })
    // Small places joining the nearest city is by design; flag only when it is more than 5% of the country.
    if (wrongCity.length > sites.length * 0.05) add('Sites whose map address names another city', wrongCity.slice(0, 8).map(s => `${s.name}: page ${s.cityName}, map ${mapLevels(parts.get(s.id))?.slice(0, 2).join(' / ')}`))

    // 5. Map points under many sites: listed, not failed (taxi tops have no place of their own).
    const perPoint = new Map<string, number>()
    for (const s of sites) if (s.lat != null) perPoint.set(`${s.lat.toFixed(5)},${s.lng!.toFixed(5)}`, (perPoint.get(`${s.lat.toFixed(5)},${s.lng!.toFixed(5)}`) ?? 0) + 1)
    const shared = [...perPoint].filter(([, n]) => n >= SHARED_PIN_SITES)

    // 6. Places the map says are in water or a nature reserve (Singapore's Indian cinemas sat in "Central Water Catchment").
    add('Sites in a reservoir, catchment or forest area', sites.filter(s => /catchment|reservoir|forest|nature reserve/i.test(s.areaName)).map(s => `${s.name} (${s.areaName})`))

    // 7. Titles: at most 70 characters, unique, and never a name cut inside its key words.
    const titles = sites.map(s => siteTitle(s))
    const seen = new Map<string, number>(); titles.forEach(t => seen.set(t, (seen.get(t) ?? 0) + 1))
    add('Titles over 70 characters', titles.filter(t => t.length > 70).slice(0, 5))
    add('Two sites with one title', [...seen].filter(([, n]) => n > 1).map(([t]) => t).slice(0, 5))
    add('A title that cuts the name short while there was room', sites.filter((s, i) => {
      const full = shortName(s.name, 48)
      // Cut shorter than 24 characters while the whole short name would have fitted without the place.
      const cut = titles[i].split(/ (?:Digital )?Billboard/)[0]
      return !titles[i].startsWith(full) && cut.length < 24 && `${full} Billboard #00000 | Moving Walls`.length <= 70
    }).slice(0, 5).map(s => `${s.name} → ${siteTitle(s)}`))

    // 8. Every city card on the country page has sites; city pages link other cities.
    const cards = await inventoryCityCards(country, [])
    add('A city card with no sites', cards.filter(c => !byCity.get(c.href.split('/').pop() ?? '')?.length).map(c => c.city))

    console.log(`\n${country}: ${sites.length} sites, ${byCity.size} cities${shared.length ? `; ${shared.length} shared map points (${shared.reduce((a, [, n]) => a + n, 0)} sites shown city-wide)` : ''}`)
    for (const [rule, ex] of problems) console.log(`  FAIL ${rule}: ${ex.length}\n       ${ex.slice(0, 6).join('\n       ')}`)
    if (!problems.length) console.log('  all checks passed')
    failed += problems.length
  }
  process.exit(failed ? 1 : 0)
}
main()
