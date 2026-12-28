// Place pages for a country whose cities come from the map rule (mapCities in normalize.ts: every country
// without a place plan, India included). Runs the website's own site builder on the snapshot, so it checks
// what the pages will show. places.check.ts hands over to this file for such a country.
//   npx -y tsx@4 --tsconfig tsconfig.json src/lib/inventory/places-map.check.ts india
// INVENTORY_SNAPSHOT_DIR picks another snapshot folder (default .inventory).
import Module from 'node:module'
// The website's modules say 'server-only'; here they run outside Next, so that import is empty.
const M = Module as unknown as { _load: (req: string, ...rest: unknown[]) => unknown }
const load = M._load
M._load = function (req: string, ...rest: unknown[]) { return req === 'server-only' ? {} : load.call(this, req, ...rest) }
try { process.loadEnvFile('.env.local') } catch { /* none: staff corrections are skipped */ }
process.env.INVENTORY_PREVIEW ??= '1'

async function main() {
  const country = process.argv[2] ?? 'india'
  const { sitesFor } = await import('./source')
  const { countrySnapshot } = await import('./snapshot')
  const { CITY_DISTRICTS, STATE_PAGES } = await import('../../data/place-names')
  const { slugify } = await import('./normalize')
  const sites = await sitesFor(country)
  const rows = countrySnapshot(country)?.records ?? []
  let bad = 0
  const check = (ok: boolean, m: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) bad++ }

  const cities = new Map<string, { name: string; n: number }>()
  for (const s of sites) cities.set(s.citySlug, { name: s.cityName, n: (cities.get(s.citySlug)?.n ?? 0) + 1 })
  console.log(`${country}: ${sites.length} sites in ${cities.size} cities\n`)
  for (const [, c] of [...cities.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 15)) console.log(`${c.name.padEnd(22)} ${String(c.n).padStart(6)}`)
  console.log(cities.size > 15 ? `… and ${cities.size - 15} more\n` : '')

  check(sites.length > 0, 'the snapshot makes pages')
  check(new Set(sites.map(s => s.id)).size === sites.length, 'no site appears twice')
  check(sites.every(s => s.citySlug && s.areaSlug), 'every site has a city and an area')
  // One page per city: two slugs that differ only by spaces or hyphens are one place spelt twice.
  const flat = new Map<string, string[]>()
  for (const slug of cities.keys()) flat.set(slug.replace(/-/g, ''), [...(flat.get(slug.replace(/-/g, '')) ?? []), slug])
  const twice = [...flat.values()].filter(l => l.length > 1)
  check(!twice.length, `one spelling per city (${twice.map(l => l.join(' / ')).join(', ') || 'none spelt twice'})`)
  // A state is never a city, where the address levels are state and district (Rif, 28 Dec 2026). A CMS state
  // page (STATE_PAGES) is not built from sites, so it never shows up here.
  if (CITY_DISTRICTS[country]) {
    const plan = CITY_DISTRICTS[country]
    const states = new Set(rows.flatMap(r => [r.adminLevel1Name, r.resolved?.adminLevel1Name]).filter((n): n is string => !!n)
      .filter(n => !plan.wholeStates.includes(n)).map(slugify))
    const asCity = [...cities.keys()].filter(c => states.has(c))
    check(!asCity.length, `no state is a city (${asCity.join(', ') || 'none'})`)
    const pages = Object.keys(STATE_PAGES).filter(k => k.startsWith(`${country}/`)).map(k => k.split('/')[1])
    check(pages.every(p => !cities.has(p)), `a CMS state page is never also a city (${pages.join(', ') || 'none'})`)
  }
  check(!sites.some(s => /\buntitled\b/i.test(s.name)), 'no placeholder ("Untitled") site name')
  console.log(bad ? `\n${bad} FAILED` : '\nall passed')
  process.exit(bad ? 1 : 0)
}
main()
