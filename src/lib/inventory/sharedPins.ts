// Outdoor sites that share one exact map pin (3 or more), for onboarding to confirm
// (Rif, 30 Nov 2026). The same pins defaultPins() already refuses to trust. Sites with
// different names on one pin look like a placeholder; the same name may simply be
// several faces at one place, so the two are told apart.

import { defaultPins, isOutdoorRecord } from './normalize'
import type { InventoryRecord } from './types'

export type SharedPin = { sites: number; names: number; others: { id: string; name: string }[] }

// Numbering ("Wall 1", "Wall 2") doesn't make a different place.
const bare = (n: string | null | undefined) => (n ?? '').toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim()

export function sharedPins(records: InventoryRecord[], list = 10): Map<string, SharedPin> {
  const pins = defaultPins(records), groups = new Map<string, InventoryRecord[]>()
  for (const r of records) { const g = r.geoms?.[0]; if (g && pins.has(g) && isOutdoorRecord(r)) groups.set(g, [...(groups.get(g) ?? []), r]) }
  const out = new Map<string, SharedPin>()
  for (const g of groups.values()) {
    if (g.length < 2) continue // one outdoor site among indoor screens of the same building
    const names = new Set(g.map(r => bare(r.name))).size
    for (const r of g) out.set(r.id, { sites: g.length, names, others: g.filter(o => o.id !== r.id).slice(0, list).map(o => ({ id: o.id, name: o.name?.trim() || o.referenceId || o.id })) })
  }
  return out
}
