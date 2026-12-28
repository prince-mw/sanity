// Inventory pages: where the sites come from. Server code only — never import
// this from a client component.
// With a snapshot from `npm run inventory:pull` (scripts/inventory-pull.mjs,
// reading the Inventory API) the pages show that; without one they show the
// Kuala Lumpur sample (src/data/inventory-sample.ts) on dev and staging only.
// Pages only ever receive PublicSite — owners and prices stay on the server.

import { SAMPLE_RECORDS, SAMPLE_LEVELS, FAMOUS_AREAS } from '@/data/inventory-sample'
import { CITY_GUIDE_DRAFTS } from '@/data/city-guide-drafts'
import { COUNTRY_GUIDE_DRAFTS } from '@/data/country-guide-drafts'
import { PLACE_PLANS, PLACE_NAMES, CITY_DISTRICTS } from '@/data/place-names'
import { isPublishable, placementOf, defaultPins, isOutdoorRecord, needsPhoto, toPublicSite, areaPages, assignAreas, uniqueSlugs, placeOf, buildPlaceRules, mapCities, withCityDistricts, withMapLevels, regionBelowState, regionNameKeys, slugify, type AreaPage, type AreaAnchor, type PlaceRules } from './normalize'
import { withPinState } from './pinStates'
import { countrySnapshot, snapshotIndex, snapshotVersion, englishNames, prebuiltSites } from './snapshot'
import { listCorrections, correctionsStamp } from './corrections'
import { applyCorrections, type Correction } from './correctionsCore'
import { withPinAddress } from './addressCheck'
import type { InventoryRecord, LevelMap, PublicSite } from './types'

/** A snapshot of the live (production) API is in place. */
const liveSnapshot = () => { const i = snapshotIndex(); return !!i && !i.staging && Object.keys(i.countries).length > 0 }

/**
 * True while the pages show anything other than live inventory: the built-in
 * sample, or the staging API (a separate environment, not in
 * sync with production: Sandeep, 16 Nov 2026). Such pages carry noindex and SAMPLE tags.
 */
export const usingSample = () => !liveSnapshot()

/**
 * Sample and test data must never reach the live site. They show only on a
 * developer's machine and on stg.movingwalls.com (or with INVENTORY_PREVIEW=1);
 * on production the inventory pages stay off until a live snapshot exists.
 */
export function inventoryEnabled(): boolean {
  if (liveSnapshot()) return true
  if (process.env.INVENTORY_PREVIEW === '1' || process.env.NODE_ENV === 'development') return true
  return /(^|\/\/)stg\./.test(process.env.NEXT_PUBLIC_SITE_URL ?? '')
}

/** The countries the inventory has sites in: the snapshot's list, else the sample's. */
export async function inventoryCountries(): Promise<{ slug: string; name: string }[]> {
  if (!inventoryEnabled()) return []
  const index = snapshotIndex()
  if (index) return Object.entries(index.countries).map(([slug, c]) => ({ slug, name: c.name }))
  const names = new Set(SAMPLE_RECORDS.map(r => r.adminLevel0Name?.trim()).filter((n): n is string => !!n))
  return Array.from(names).map(name => ({ slug: slugify(name), name }))
}

/**
 * Whether a country's location pages use the inventory template (Rif, 17 Dec 2026): only the countries the
 * Inventory API has. Every other country keeps movingwalls.com's own pages (legacyCountry/legacyCity), untouched.
 */
export async function inventoryCountry(slug: string): Promise<boolean> {
  return (await inventoryCountries()).some(c => c.slug === slug)
}

/** Which address level is the city and which the area. A country without a setting uses the common shape; toPublicSite falls back per record, so no site is dropped. */
const DEFAULT_LEVELS: LevelMap = { city: 2, area: 3 }

function records(countrySlug: string): { rows: InventoryRecord[]; test: boolean } {
  if (!inventoryEnabled()) return { rows: [], test: false }
  if (snapshotIndex()) {
    const snap = countrySnapshot(countrySlug)
    return { rows: snap?.records ?? [], test: !!snap?.staging }
  }
  return { rows: countrySlug === 'malaysia' ? SAMPLE_RECORDS : [], test: false }
}

/**
 * Named areas with a map point, from the city's written guide (its area cards).
 * Content attaches where it meets the inventory; it never decides which sites show.
 */
function areaAnchors(countrySlug: string, citySlug: string): AreaAnchor[] {
  const cities = CITY_GUIDE_DRAFTS[`${countrySlug}/${citySlug}`]?.audiences?.cities ?? []
  return cities.flatMap(c => (typeof c.lat === 'number' && typeof c.lng === 'number' && c.name ? [{ name: c.name, lat: c.lat, lng: c.lng }] : []))
}

/** A country's place rules, with its big cities from the approved country guide (null = address levels only). */
const placeRules = (countrySlug: string, kept: { r: InventoryRecord; s: PublicSite }[]): PlaceRules | null =>
  PLACE_PLANS[countrySlug] ? buildPlaceRules(PLACE_PLANS[countrySlug], COUNTRY_GUIDE_DRAFTS[countrySlug]?.audiences?.cities ?? [], kept) : null

// Normalising ~10,000 records is cheap once, not on every call: keep the
// result per country until its snapshot file changes.
const normalised = new Map<string, { version: string; sites: PublicSite[] }>()

/** Sites on one map point from which it counts as a shared (default) pin for areas. */
export const SHARED_PIN_SITES = 10

/** A map pin in a reservoir, water catchment, forest or nature reserve is a wrong pin, not a place
 *  (Singapore's 4 Indian cinemas sat in "Central Water Catchment"). Hidden until onboarding moves the
 *  pin (Rif, 8 Dec 2026): a rule for every country, not a list of sites. */
export const WATER_OR_RESERVE = /catchment|reservoir|forest|nature reserve/i
const inWaterOrReserve = (s: PublicSite) => WATER_OR_RESERVE.test(s.areaName ?? '')

/** What a build-time list depends on: the pull, staff corrections, English names and whether inventory shows. */
const pullKey = (countrySlug: string) => { const c = snapshotIndex()?.countries[countrySlug]; return `${c?.pulledAt ?? ''}|${c?.sites ?? 0}` }
/** The cities a country's plan lists (CITY_DISTRICTS, its whole-state cities included): never one place by distance. */
const listedCities = (countrySlug: string) => { const p = CITY_DISTRICTS[countrySlug]; return p ? [...p.cities.map(c => c.name), ...p.wholeStates] : [] }

export const prebuiltKey = (countrySlug: string, corrections: Correction[]) =>
  `${pullKey(countrySlug)}|${correctionsStamp(corrections)}|${Object.keys(englishNames(countrySlug)).length}|${inventoryEnabled()}`

/** Monthly rate per publishable site, for the build-time file (scripts/inventory-prebuild.ts). Server only. */
export function sitePrices(countrySlug: string): { priceKey: string; prices: Record<string, { monthly: number; currency?: string | null }> } {
  const prices: Record<string, { monthly: number; currency?: string | null }> = {}
  for (const r of records(countrySlug).rows) {
    if (!isPublishable(r)) continue
    const p = (r.prices ?? []).find(x => x.monthly || x.daily)
    const monthly = p ? p.monthly ?? (p.daily ? p.daily * 30 : 0) : 0
    if (p && monthly) prices[r.id] = { monthly, currency: p.currency ?? null }
  }
  return { priceKey: pullKey(countrySlug), prices }
}

function countrySites(countrySlug: string, corrections: Correction[] = []): PublicSite[] {
  const version = `${snapshotVersion(countrySlug)}|${correctionsStamp(corrections)}|${Object.keys(englishNames(countrySlug)).length}`
  const key = `${countrySlug}:${inventoryEnabled()}`
  const hit = normalised.get(key)
  if (hit && hit.version === version) return hit.sites
  // The build's ready-made list, while it still matches this pull, these staff corrections and names.
  const pre = prebuiltSites(countrySlug)
  if (pre && pre.key === prebuiltKey(countrySlug, corrections)) {
    normalised.set(key, { version, sites: pre.sites })
    return pre.sites
  }
  const { rows, test } = records(countrySlug)
  const levels = SAMPLE_LEVELS[countrySlug] ?? DEFAULT_LEVELS
  // The display bar (placementOf; Rif, 14 Nov 2026): show only when two of stored state, map
  // point and address agree; a wrong or default pin shows without a pin; the rest is held.
  // `r` from here on carries the agreed levels.
  const address = PLACE_PLANS[countrySlug]?.address ?? null
  const pins = defaultPins(rows.filter(isPublishable))
  const english = englishNames(countrySlug)
  // Staff corrections first (correctionsCore.ts): a corrected place is locked against the
  // map-point rule, and a site staff hid never reaches a page.
  const bySite = new Map<string, Correction[]>()
  for (const c of corrections) bySite.set(c.siteId, [...(bySite.get(c.siteId) ?? []), c])
  const kept = rows.filter(isPublishable)
    .map(raw => (bySite.has(raw.id) ? applyCorrections(raw, bySite.get(raw.id)!) : raw))
    // English names (Rif, 14 Nov 2026: English only), unless staff corrected the name.
    .map(r => (r.name && english[r.name] && !(bySite.get(r.id) ?? []).some(c => c.field === 'name') ? { ...r, name: english[r.name] } : r))
    .filter(r => !(r as { hiddenByStaff?: boolean }).hiddenByStaff)
    .filter(r => !needsPhoto(r))
    .flatMap(r => {
      // The built-in sample is hand-placed and never went through the pull's map-point check, so
      // the display bar would hold all of it (staging without a key showed no sites, 19 Nov 2026).
      if ((r as { placeLocked?: boolean }).placeLocked || !snapshotIndex()) return [r]
      // Pins the API gave no state: Penang and Terengganu only (pinStates.ts).
      const p = placementOf(withPinState(countrySlug, r), address, pins.has(r.geoms?.[0] ?? '') && isOutdoorRecord(r))
      return p.display === 'hold' ? [] : [p.record]
    })
    // After placement, which still reads the API's own address.
    .map(r => withPinAddress(countrySlug, r))
    .flatMap(r => { const s = toPublicSite(r, levels); return s ? [{ r, s }] : [] })
  const rules = placeRules(countrySlug, kept)
  // Malaysia: its approved place plan. Every other country: cities by map point (mapCities), the
  // same rule for all; a place staff corrected keeps it.
  const locked = (r: InventoryRecord) => !!(r as { placeLocked?: boolean }).placeLocked
  // One map point under many sites (taxi tops and other moving screens: 440 in Bangkok on two
  // default pins) says the city, not the area: those sites are the city's, with no area of their own.
  const perPoint = new Map<string, number>()
  for (const { r } of kept) { const g = r.geoms?.[0]; if (g) perPoint.set(g, (perPoint.get(g) ?? 0) + 1) }
  const sharedPin = (r: InventoryRecord) => (perPoint.get(r.geoms?.[0] ?? '') ?? 0) >= SHARED_PIN_SITES
  const noArea = new Set(kept.filter(k => sharedPin(k.r)).map(k => k.r.id))
  // Where OpenStreetMap's "region" is below the state (Indonesia's kota), it can name the city.
  const regionIsCity = regionBelowState(kept.map(k => k.r.mapParts))
  // An area named after a state or region (the API's "Hai Duong" for sites in Thái Bình, "Bến Tre" in
  // Mỹ Tho) is a wrong address level: those sites are the city's (the consistency check's rule 3).
  const regions = regionNameKeys(rows)
  const regionArea = (s: PublicSite) => s.areaSlug !== s.citySlug && regions.has(s.areaSlug.replace(/-/g, ''))
  const base = rules ? kept.map(({ r, s }) => placeOf(r, s, rules))
    : snapshotIndex() ? [...kept.filter(k => locked(k.r)).map(k => k.s), ...mapCities(kept.filter(k => !locked(k.r)).map(k => ({ r: withCityDistricts(withMapLevels(k.r, regionIsCity), k.s, CITY_DISTRICTS[countrySlug]), s: k.s })), PLACE_NAMES[countrySlug], listedCities(countrySlug))
      .map(s => (noArea.has(s.id) || regionArea(s) ? { ...s, areaName: s.cityName, areaSlug: s.citySlug } : s))]
    : kept.map(({ s }) => s)
  const byCity = new Map<string, PublicSite[]>()
  for (const s of base.filter(s => !inWaterOrReserve(s))) byCity.set(s.citySlug, [...(byCity.get(s.citySlug) ?? []), s])
  const sites = uniqueSlugs(Array.from(byCity.entries()).flatMap(([city, list]) => assignAreas(list, areaAnchors(countrySlug, city))))
    .filter(s => !inWaterOrReserve(s))
    .map(s => (snapshotIndex() && regionArea(s) ? { ...s, areaName: s.cityName, areaSlug: s.citySlug } : s))
    .map(s => (test ? { ...s, sample: true } : s))
    // Sites with a photo lead every list; the API's own order is kept within each group.
    .sort((a, b) => Number(b.photos.length > 0) - Number(a.photos.length > 0))
  normalised.set(key, { version, sites })
  return sites
}

export async function sitesFor(countrySlug: string, citySlug?: string): Promise<PublicSite[]> {
  const all = countrySites(countrySlug, snapshotIndex() ? await listCorrections(countrySlug) : [])
  return citySlug ? all.filter(s => s.citySlug === citySlug) : all
}

export async function areasFor(countrySlug: string, citySlug: string): Promise<AreaPage[]> {
  const famous = [
    ...areaAnchors(countrySlug, citySlug).map(a => a.name),
    ...(snapshotIndex() ? [] : FAMOUS_AREAS[`${countrySlug}/${citySlug}`] ?? []),
  ].filter((n, i, a) => a.indexOf(n) === i)
  const pages = areaPages(await sitesFor(countrySlug, citySlug), famous)
  // With the inventory, a guide area with no sites is not a page: it would show the media-owner
  // version and random sites from elsewhere in the city (Dinesh, 8 Dec 2026). Inventory decides places.
  return snapshotIndex() ? pages.filter(a => a.sites.length > 0) : pages
}

/**
 * Indicative media investment for a set of sites over a campaign length, as a
 * range (±10% of the summed monthly rates), server-side only. The per-site
 * rates never leave this function: a proposal shows one total, marked an
 * estimate (Rif, 11 Nov 2026).
 */
export async function indicativeInvestment(countrySlug: string, ids: string[], weeks: number | null): Promise<{ currency: string; low: number; high: number; priced: number } | null> {
  // Only sites the website shows: a saved proposal must not price one that was taken off (no photo, held, hidden).
  const shown = new Set((await sitesFor(countrySlug)).map(s => s.id))
  const want = new Set(ids.filter(id => shown.has(id)))
  // The build's rates when they are from this pull (a fresh server then skips the raw snapshot).
  const pre = prebuiltSites(countrySlug)
  const rates = pre && pre.priceKey === pullKey(countrySlug) ? pre.prices : sitePrices(countrySlug).prices
  const months = Math.max(0.25, (weeks ?? 4) / 4.33)
  let sum = 0, priced = 0, currency = 'MYR'
  for (const id of want) {
    const p = rates[id]
    if (!p) continue
    sum += p.monthly * months; priced++; currency = p.currency ?? currency
  }
  if (!priced) return null
  const round = (n: number) => Math.round(n / 1000) * 1000
  return { currency, low: round(sum * 0.9), high: round(sum * 1.1), priced }
}
