import 'server-only'

// Sites kept off the website because they have no photo (Rif, 30 Nov 2026), for
// following up with onboarding: /staff/inventory/photos and its CSV. One place
// for the list and its filters, so the download is always what the page shows.

import { PLACE_PLANS } from '@/data/place-names'
import { applyCorrections } from './correctionsCore'
import { defaultPins, isOutdoorRecord, needsPhoto, parsePoint, placementOf, HOLD_REASONS } from './normalize'
import { withPinState } from './addressCheck'
import { countrySnapshot } from './snapshot'
import { staffSites } from './staffInventory'

export type PhotoSite = {
  id: string; ref: string; name: string; apiName: string | null
  state: string; district: string; address: string | null; addressFromMap: boolean
  format: string; setting: 'Outdoor' | 'Indoor'; venue: string | null
  mapUrl: string | null
  /** What else keeps it off the website; null = a photo is all it needs. */
  alsoNeeds: string | null
}
export type PhotoFilters = { need?: string; state?: string; format?: string; setting?: string; q?: string }

export async function missingPhotos(country: string) {
  const { sites, pulledAt, staging } = await staffSites(country)
  const rules = PLACE_PLANS[country]?.address ?? null
  const pins = defaultPins(sites.map(s => s.raw))
  const live = sites.filter(s => !s.hidden)
  const rows: PhotoSite[] = live.flatMap(s => {
    const r = applyCorrections(s.raw, s.corrections)
    if (!needsPhoto(r)) return []
    // The photo rule hides the location verdict, so ask for it again.
    const place = r.placeLocked ? null : placementOf(withPinState(country, r), rules, pins.has(r.geoms?.[0] ?? '') && isOutdoorRecord(r))
    const at = place?.record ?? r
    const held = place?.display === 'hold'
    const point = held || place?.display === 'no-pin' ? null : parsePoint(at.geoms?.[0])
    const address = at.address?.trim() || null
    return [{
      id: r.id, ref: r.referenceId ?? r.id, name: s.englishName ?? r.name ?? r.id, apiName: s.englishName ? r.name ?? null : null,
      state: at.adminLevel1Name ?? 'Not known', district: at.adminLevel2Name ?? '',
      address: address ?? (point ? at.mapAddress ?? null : null), addressFromMap: !address && !!point && !!at.mapAddress,
      format: r.displayFormatName ?? r.typeName ?? 'Not set', setting: isOutdoorRecord(r) ? 'Outdoor' as const : 'Indoor' as const,
      venue: r.venueTaxonomyName?.split('>').pop()?.trim() || null,
      mapUrl: point ? `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}` : null,
      alsoNeeds: held ? HOLD_REASONS[place!.reason ?? 'three-way'] : null,
    }]
  }).sort((a, b) => Number(!!a.alsoNeeds) - Number(!!b.alsoNeeds) || a.state.localeCompare(b.state) || a.name.localeCompare(b.name))
  // A local copy can be marked live to preview the look; the address it was pulled from doesn't lie.
  const from = (countrySnapshot(country) as { source?: string } | null)?.source ?? ''
  return { rows, real: live.length, pulledAt, staging: staging || /-stg\./.test(from) }
}

export function filterPhotos(rows: PhotoSite[], f: PhotoFilters): PhotoSite[] {
  const needle = (f.q ?? '').trim().toLowerCase()
  return rows.filter(r => (f.need === 'photo' ? !r.alsoNeeds : f.need === 'location' ? !!r.alsoNeeds : true)
    && (!f.state || r.state === f.state) && (!f.format || r.format === f.format) && (!f.setting || r.setting === f.setting)
    && (!needle || [r.name, r.apiName, r.ref, r.address, r.district].some(v => v?.toLowerCase().includes(needle))))
}
