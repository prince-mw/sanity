import 'server-only'

// The inventory decides which places exist (Rif, 11 Nov 2026): a city with
// sites gets a card on its country page and a page of its own, whether or not
// Sanity has a page for it. Sanity content attaches when the slugs meet; it is
// never a condition for showing inventory.

import { areasFor, sitesFor } from '@/lib/inventory/source'
import type { PublicSite } from '@/lib/inventory/types'
import { AREA_MIN_SITES } from '@/lib/inventory/normalize'
import { PLACE_PHOTOS } from '@/data/place-photos'
import { STATE_PAGES } from '@/data/place-names'

export type CityCard = { country: string; city: string; href: string; description: string; billboards: string; image: string; imageAlt?: string; imageCredit?: { by: string; license: string; source: string }; compact?: boolean }

/** Where each map point resolved (country, state, district…), for countries with a state page (STATE_PAGES). */
const MAP_POINTS: Record<string, () => Promise<Record<string, (string | null)[]>>> = {
  india: async () => (await import('@/data/map-places-india.json')).default as unknown as Record<string, (string | null)[]>,
}

export const isStatePage = (countrySlug: string, slug: string) => `${countrySlug}/${slug}` in STATE_PAGES

/**
 * A state page's cities, biggest first: every inventory city most of whose sites' map points resolve to the
 * state (Kerala → Kochi, Thrissur, Thiruvananthapuram…). The inventory decides; no hand list of cities.
 * Empty for any page that isn't a state page.
 */
export async function stateCities(countrySlug: string, stateSlug: string): Promise<{ name: string; slug: string; sites: PublicSite[] }[]> {
  const state = STATE_PAGES[`${countrySlug}/${stateSlug}`]
  const load = MAP_POINTS[countrySlug]
  if (!state || !load) return []
  const points = await load()
  const inState = (s: PublicSite) => s.lat != null && s.lng != null && points[`${s.lat.toFixed(6)},${s.lng.toFixed(6)}`]?.[1] === state
  const by = new Map<string, PublicSite[]>()
  for (const s of await sitesFor(countrySlug)) by.set(s.citySlug, [...(by.get(s.citySlug) ?? []), s])
  return Array.from(by.values())
    .filter(list => list.filter(inState).length * 2 > list.length)
    .map(list => ({ name: list[0].cityName, slug: list[0].citySlug, sites: list }))
    .sort((a, b) => b.sites.length - a.sites.length)
}

/** Above CARDS_MAX cities a country page is a wall of cards (India has 216, 22 Dec 2026): the CARDS_TOP biggest
 *  and every city with its own CMS page stay cards, the rest are listed as links under them. */
const CARDS_MAX = 72
const CARDS_TOP = 24

/**
 * The country page's place cards: the CMS cards plus a card for every place
 * the inventory has that the CMS does not list yet. Every card shows the
 * inventory's site count, cards run biggest first, and no two inventory cards
 * share a photo (test data reuses one photo across hundreds of sites).
 */
export async function inventoryCityCards(countrySlug: string, have: CityCard[]): Promise<CityCard[]> {
  const by = new Map<string, PublicSite[]>()
  for (const s of await sitesFor(countrySlug)) by.set(s.citySlug, [...(by.get(s.citySlug) ?? []), s])
  if (!by.size) return have
  // A state page's card counts its cities' sites (Kerala, 22 Dec 2026).
  const stateCount = new Map<string, number>()
  for (const c of have) {
    const slug = c.href.split('/').pop() ?? ''
    if (isStatePage(countrySlug, slug)) stateCount.set(slug, (await stateCities(countrySlug, slug)).reduce((n, city) => n + city.sites.length, 0))
  }
  const count = (href: string) => { const slug = href.split('/').pop() ?? ''; return stateCount.get(slug) ?? by.get(slug)?.length ?? 0 }
  const used = new Set(have.map(c => c.image).filter(Boolean))
  const added = Array.from(by.entries())
    .filter(([slug]) => !have.some(c => c.href === `/locations/${countrySlug}/${slug}`))
    .sort((a, b) => b[1].length - a[1].length)
    .map(([slug, list]) => {
      const areaCounts = new Map<string, number>()
      for (const s of list) if (s.areaName !== s.cityName) areaCounts.set(s.areaName, (areaCounts.get(s.areaName) ?? 0) + 1)
      // Only areas big enough for a page: one stray site made Gurugram "483 sites across Nuh".
      const areas = [...areaCounts.entries()].filter(([, c]) => c >= AREA_MIN_SITES).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a]) => a)
      const image = list.flatMap(s => s.photos).find(u => !used.has(u)) ?? ''
      if (image) used.add(image)
      return {
        country: list[0].countryName, city: list[0].cityName, href: `/locations/${countrySlug}/${slug}`,
        description: `${list.length} advertising ${list.length === 1 ? 'site' : 'sites'}${areas.length ? ` across ${areas.join(', ')}` : ''}.`,
        billboards: String(list.length), image,
      }
    })
  // A place with a landmark photo (src/data/place-photos.ts) shows it, CMS cards included.
  const withPhoto = (c: CityCard): CityCard => {
    const photo = PLACE_PHOTOS[`${countrySlug}/${c.href.split('/').pop()}`]
    return photo ? { ...c, image: photo.image, imageAlt: photo.alt, imageCredit: { by: photo.by, license: photo.license, source: photo.source } } : c
  }
  // The inventory decides places: a CMS card with no sites (an old topic page such as the
  // Philippines' "EDSA" or "Universities", or a second spelling of a city) is not a city card
  // (Dinesh, 8 Dec 2026). Its page still exists.
  const statePage = (c: CityCard) => isStatePage(countrySlug, c.href.split('/').pop() ?? '')
  const cards = [...have.filter(c => count(c.href) > 0 || statePage(c)).map(c => ({ ...c, billboards: count(c.href) ? String(count(c.href)) : '' })), ...added]
    .map(withPhoto)
    .sort((a, b) => count(b.href) - count(a.href))
  if (cards.length <= CARDS_MAX) return cards
  const own = new Set(have.map(c => c.href))
  return cards.map((c, i): CityCard => (i < CARDS_TOP || own.has(c.href) ? c : { ...c, description: '', image: '', imageAlt: undefined, imageCredit: undefined, compact: true }))
}

/** The fields a city page needs, built from the inventory when Sanity has no page for the city. */
export async function inventoryCity(countrySlug: string, citySlug: string) {
  const sites = await sitesFor(countrySlug, citySlug)
  if (!sites.length) return null
  const name = sites[0].cityName, country = sites[0].countryName
  const description = `Billboard and digital out-of-home advertising in ${name}${name.toLowerCase() === country.toLowerCase() ? '' : `, ${country}`}: ${sites.length} ${sites.length === 1 ? 'site' : 'sites'} to plan, with their audiences and screen specifications.`
  return {
    _id: `inventory-${countrySlug}-${citySlug}`,
    city: name, slug: { current: citySlug }, country: { country, slug: { current: countrySlug } },
    heroTitle: `Billboard advertising in ${name}`, description, fullDescription: description,
    highVisibilityBillboards: [], mediaTypes: [], faqs: [], sections: [], isActive: true,
  }
}

/**
 * A country that is one city (Singapore): its page shows that city's areas instead of one card
 * leading to /singapore/singapore (Dinesh, 8 Dec 2026). The city card stays first, as "All of …".
 * Areas need AREA_MIN_SITES sites, the same rule as an area page.
 */
export async function oneCityCards(countrySlug: string, cards: CityCard[]): Promise<CityCard[]> {
  if (cards.length !== 1) return cards
  const city = cards[0], citySlug = city.href.split('/').pop() ?? ''
  const areas = (await areasFor(countrySlug, citySlug)).filter(a => a.slug !== citySlug && a.sites.length >= AREA_MIN_SITES)
  if (areas.length < 2) return cards
  const used = new Set([city.image].filter(Boolean))
  return [{ ...city, city: `All of ${city.city}` }, ...areas.map(a => {
    const image = a.sites.flatMap(s => s.photos).find(u => !used.has(u)) ?? ''
    if (image) used.add(image)
    return { country: city.country, city: a.name, href: `${city.href}/${a.slug}`, description: `${a.sites.length} advertising ${a.sites.length === 1 ? 'site' : 'sites'} in ${a.name}, ${city.city}.`, billboards: String(a.sites.length), image }
  })]
}

