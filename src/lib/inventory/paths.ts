import type { PublicSite } from './types'

// Links to inventory pages, usable on the server and in the browser.

/** A site's page: /locations/{country}/{city}/{site}, no area level (Rif, 7 Dec 2026, Dinesh's review). */
export const sitePath = (s: Pick<PublicSite, 'countrySlug' | 'citySlug' | 'slug'>) => `/locations/${s.countrySlug}/${s.citySlug}/${s.slug}`
export const areaPath = (country: string, city: string, area: string) => `/locations/${country}/${city}/${area}`

/** "Bukit Bintang, Kuala Lumpur", or just "Kuala Lumpur" when the area is the city (Dinesh, 7 Dec 2026: no doubled KL). */
export function placeLabel(s: { areaName: string; areaSlug: string; cityName: string; citySlug: string }): string {
  return s.areaSlug === s.citySlug || s.areaName.toLowerCase() === s.cityName.toLowerCase() ? s.cityName : `${s.areaName}, ${s.cityName}`
}
