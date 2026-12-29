import 'server-only'

// The inventory's city and area pages for sitemap.xml (docs/specs/sitemap-inventory-places.md).
// Places come from sitesFor() and areasFor(), the same functions that decide whether a page exists,
// so the sitemap can't name a page that isn't there and a new country needs no change here.

import { areasFor, inventoryCountries, inventoryEnabled, sitesFor, usingSample } from './source'
import { areaPath } from './paths'

export type SitemapPlace = { path: string; level: 'city' | 'area' }

export async function sitemapPlaces(): Promise<SitemapPlace[]> {
  // Sample and staging data carry noindex: never in a sitemap.
  if (!inventoryEnabled() || usingSample() || process.env.INVENTORY_PREVIEW === '1') return []
  const out: SitemapPlace[] = []
  for (const { slug: country } of await inventoryCountries()) {
    try {
      const places: SitemapPlace[] = []
      for (const city of new Set((await sitesFor(country)).map(s => s.citySlug))) {
        places.push({ path: `/locations/${country}/${city}`, level: 'city' })
        for (const area of await areasFor(country, city)) {
          // An "area" named like its city redirects to the city's page.
          if (area.slug !== city) places.push({ path: areaPath(country, city, area.slug), level: 'area' })
        }
      }
      out.push(...places)
    } catch (error) {
      console.error(`Sitemap: inventory places of ${country} left out:`, error)
    }
  }
  return out
}
