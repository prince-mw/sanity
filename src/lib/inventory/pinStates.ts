// States for map pins the API gave none (Rif, 3 Dec 2026: "Penang/Terengganu only").
//
// The 30 Nov pull left 491 Malaysian pins without a state, nearly all in Penang and
// Terengganu, so those sites showed without a map pin or site page, or not at all. For those
// two states only, the record gets the API's own earlier answer for the same pin (the 14 Nov
// pull resolved every one) where OpenStreetMap agrees on the state; it agreed on all 532 it was
// asked about. A pin the API does place keeps the API's answer, so this does nothing once the
// API answers again, and the KL / Selangor border is untouched.
//
// src/data/pin-states-<country>.json is written by hand with scripts/inventory-pin-states.ts.
// Map points and place names only: no prices, nothing that isn't on a public page.

import malaysia from '../../data/pin-states-malaysia.json'
import { parsePoint } from './normalize'
import type { InventoryRecord } from './types'

export type PinState = { adminLevel1Name: string; adminLevel2Name: string | null; adminLevel3Name: string | null }
export const PIN_STATES: Record<string, string[]> = { malaysia: ['Pulau Pinang', 'Trengganu'] }
const FILES: Record<string, Record<string, PinState>> = { malaysia }

export const pointKey = (r: InventoryRecord) => { const p = parsePoint(r.geoms?.[0]); return p ? `${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : null }

export function withPinState<T extends InventoryRecord>(country: string, r: T): T {
  const only = PIN_STATES[country], file = FILES[country]
  if (!only || !file || r.resolved?.adminLevel1Name?.trim() || !r.geoms?.length) return r
  const k = pointKey(r), v = k ? file[k] : undefined
  if (!v || !only.includes(v.adminLevel1Name)) return r
  return { ...r, resolved: { ...(r.resolved ?? {}), adminLevel0Name: r.resolved?.adminLevel0Name ?? r.adminLevel0Name ?? null, ...v } }
}
