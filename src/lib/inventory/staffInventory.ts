import 'server-only'

// Everything /staff/inventory shows, built from the latest daily pull plus the
// staff corrections: per site, what the API says, what the website shows, how
// its place was decided, its hygiene issues and its corrections with status.

import { PLACE_PLANS } from '@/data/place-names'
import { countrySnapshot, snapshotIndex } from './snapshot'
import { isPublishable, isTestRecord, placementOf, defaultPins, isOutdoorRecord, needsPhoto, type PlaceSource, type Display, type HoldReason } from './normalize'
import { withPinState } from './pinStates'
import { englishNames } from './snapshot'
import { listCorrections } from './corrections'
import { applyCorrections, statusOf, type Correction, type CorrectionStatus } from './correctionsCore'
import { issue, issuesOf, type Issue } from './hygiene'
import { addressVerdicts, pointKey, withPinAddress } from './addressCheck'
import { sharedPins, type SharedPin } from './sharedPins'
import { sitesFor } from './source'
import type { InventoryRecord, PublicSite } from './types'

export type StaffSite = {
  raw: InventoryRecord
  shown: InventoryRecord
  source: PlaceSource | 'staff'
  page: Pick<PublicSite, 'cityName' | 'citySlug' | 'areaName' | 'areaSlug' | 'slug'> | null
  issues: Issue[]
  corrections: (Correction & { status: CorrectionStatus })[]
  hidden: boolean
  /** On the website: shown, shown without a pin, or held (with why). */
  display: Display
  hold: HoldReason | null
  /** The English name the website uses, when the API name was translated. */
  englishName: string | null
  /** Other outdoor sites on exactly the same map pin (3 or more in all). */
  sharedPin: SharedPin | null
}

export async function staffCountries() {
  const index = snapshotIndex()
  return index ? Object.entries(index.countries).map(([slug, c]) => ({ slug, name: c.name, sites: c.sites, pulledAt: c.pulledAt ?? null, staging: !!c.staging })) : []
}

export async function staffSites(country: string): Promise<{ sites: StaffSite[]; pulledAt: string | null; staging: boolean; corrections: (Correction & { status: CorrectionStatus; siteName: string })[] }> {
  const snap = countrySnapshot(country)
  if (!snap) return { sites: [], pulledAt: null, staging: false, corrections: [] }
  const address = PLACE_PLANS[country]?.address ?? null
  const corrections = await listCorrections(country, true)
  const bySite = new Map<string, Correction[]>()
  for (const c of corrections) bySite.set(c.siteId, [...(bySite.get(c.siteId) ?? []), c])
  const pages = new Map((await sitesFor(country)).map(s => [s.id, s]))
  const pins = defaultPins(snap.records.filter(isPublishable))
  const english = englishNames(country)
  const shared = sharedPins(snap.records.filter(isPublishable))
  const verdicts = addressVerdicts(country)
  const sites: StaffSite[] = snap.records.filter(r => isPublishable(r) || (!isTestRecord(r) && bySite.has(r.id))).map(raw => {
    const list = bySite.get(raw.id) ?? []
    const applied = list.length ? applyCorrections(raw, list) : raw
    const locked = (applied as { placeLocked?: boolean }).placeLocked
    const where = locked ? { record: applied, source: 'staff' as const, display: 'show' as Display, reason: null as HoldReason | null } : placementOf(withPinState(country, applied), address, pins.has(applied.geoms?.[0] ?? '') && isOutdoorRecord(applied))
    // No photo: held until onboarding adds one (same rule as source.ts).
    const placed = needsPhoto(applied) ? { ...where, display: 'hold' as Display, reason: 'missing-photo' as HoldReason } : where
    const statuses = list.map(c => statusOf(c, raw))
    const p = pages.get(raw.id)
    // A held site isn't on the website, so nothing is replaced there.
    const shown = placed.display === 'hold' ? placed.record : withPinAddress(country, placed.record)
    // Feedback for onboarding (Rif, 30 Nov 2026). A staff-corrected pin or address is settled, so it isn't listed.
    const pin = list.some(c => c.field === 'point') ? null : shared.get(raw.id) ?? null
    const v = verdicts[raw.id]
    const wrong = !!v?.wrong && v.address === (applied.address ?? '').trim() && v.point === pointKey(raw)
    const extra: Issue[] = [
      ...(pin ? [{ ...issue(pin.names > 1 ? 'shared-pin' : 'shared-pin-same'), label: pin.names > 1 ? `Map pin shared by ${pin.sites} outdoor sites with ${pin.names} different names` : `Map pin shared by ${pin.sites} outdoor sites with the same name` }] : []),
      ...(wrong ? [{ ...issue('address-wrong'), label: shown !== placed.record ? `Address is in another state than its pin (${v.state}): replaced from the pin` : `Address and map pin are in different states (pin: ${v.state}): which is right?` }] : []),
    ]
    return {
      raw, shown, sharedPin: pin, source: placed.source,
      page: p ? { cityName: p.cityName, citySlug: p.citySlug, areaName: p.areaName, areaSlug: p.areaSlug, slug: p.slug } : null,
      // A long Malay direction that now has a short English name is no longer a naming issue.
      // A replaced address is reported as wrong, not also as missing.
      issues: [...extra, ...issuesOf(raw, shown, placed.source, address, statuses, placed.display, placed.reason)].filter(i => !(wrong && shown !== placed.record && (i.code === 'address-from-pin' || i.code === 'no-address'))).filter(i => !(i.code === 'long-name' && english[raw.name ?? ''] && english[raw.name ?? ''].length <= 60)),
      display: placed.display, hold: placed.reason,
      englishName: raw.name && english[raw.name] && english[raw.name] !== raw.name ? english[raw.name] : null,
      corrections: list.map((c, i) => ({ ...c, status: statuses[i] })),
      hidden: !!(applied as { hiddenByStaff?: boolean }).hiddenByStaff,
    }
  })
  const byId = new Map(snap.records.map(r => [r.id, r]))
  return {
    sites, pulledAt: snap.pulledAt, staging: snap.staging,
    corrections: corrections.map(c => ({ ...c, status: statusOf(c, byId.get(c.siteId)), siteName: byId.get(c.siteId)?.name ?? c.siteId })),
  }
}
