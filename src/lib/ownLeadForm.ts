import { inventoryCountries } from '@/lib/inventory/source'
import { CRM_COUNTRIES } from '@/lib/crmCountries'

/**
 * The country whose own lead form a page should open instead of the Zoho form, or null for the Zoho form.
 * Language editions of the inventory countries (vietnam-vi, indonesia-id, thailand-th, malaysia-ms, and their
 * city pages) render through the old template because their slug isn't an inventory country, so they missed
 * the switch the inventory template makes (Rif, 21 Dec 2026: these pages get ~70% of the SEA Google Ads clicks).
 * Same rule as the inventory pages: only where the inventory is on (staging now, movingwalls.com at launch).
 */
export async function ownLeadCountryFor(slug: string): Promise<string | null> {
  const base = slug.match(/^(.+)-[a-z]{2}$/)?.[1]
  if (!base) return null
  const country = (await inventoryCountries()).find(c => c.slug === base)
  if (!country) return null
  const name = CRM_COUNTRIES.find(n => n.toLowerCase() === country.name.trim().toLowerCase())
  return name ?? null
}
