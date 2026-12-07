// Addresses in the wrong state (Rif, 30 Nov 2026: use the map pin to replace only
// missing or wrong addresses). Missing ones are mapAddress (inventory-addresses.mjs).
// This is the "wrong" half: a full address that names a different state from the
// one OpenStreetMap gives for the pin. The API's own state for a pin is not used to
// judge it: on the KL / Selangor border that boundary is often the thing that is wrong.
// Verdicts are saved per site by scripts/inventory-address-check.ts (run by hand) in
// .inventory/address-check-<country>.json, so they survive every pull.

import fs from 'node:fs'
import path from 'node:path'
import { addressState, parsePoint, weakAddress, type AddressRules } from './normalize'
import type { InventoryRecord } from './types'

export type AddressVerdict = { address: string; point: string; state: string; line: string; /** Address and pin are in different states: onboarding decides. */ wrong: boolean; /** The site's own name backs the pin, so the website uses the pin's address. */ replace: boolean }

const ISO: Record<string, Record<string, string>> = {
  malaysia: { 'MY-01': 'Johor', 'MY-02': 'Kedah', 'MY-03': 'Kelantan', 'MY-04': 'Melaka', 'MY-05': 'Negeri Sembilan', 'MY-06': 'Pahang', 'MY-07': 'Pulau Pinang', 'MY-08': 'Perak', 'MY-09': 'Perlis', 'MY-10': 'Selangor', 'MY-11': 'Trengganu', 'MY-12': 'Sabah', 'MY-13': 'Sarawak', 'MY-14': 'Kuala Lumpur', 'MY-15': 'Labuan', 'MY-16': 'Putrajaya' },
}
export const osmState = (country: string, parts: Record<string, string> | null | undefined) => ISO[country]?.[parts?.['ISO3166-2-lvl4'] ?? ''] ?? null
export const pointKey = (r: InventoryRecord) => { const p = parsePoint(r.geoms?.[0]); return p ? `${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : null }

// One spelling per state: the API has used both ("Pulau Pinang" / "Penang", "Trengganu" / "Terengganu").
const ALIASES: Record<string, string> = { penang: 'pulau pinang', terengganu: 'trengganu', malacca: 'melaka', 'wilayah persekutuan kuala lumpur': 'kuala lumpur' }
export const stateKey = (s: string | null | undefined) => { const t = (s ?? '').trim().toLowerCase(); return ALIASES[t] ?? t }

/** True only when the address clearly names another state and never mentions the pin's. */
export function wrongState(address: string | null | undefined, pinState: string | null, rules: AddressRules | null): boolean {
  if (!pinState || !rules || weakAddress(address)) return false
  const said = addressState(address, rules)
  if (!said || stateKey(said) === stateKey(pinState)) return false
  // "60000 Kuala Lumpur, Selangor" names both: a border address, not a wrong one.
  const names = [pinState, ...(Object.entries(rules.states).find(([k]) => stateKey(k) === stateKey(pinState))?.[1] ?? [])]
  const a = address!.toLowerCase()
  return !names.some(n => a.includes(n.toLowerCase()))
}

const plain = (s: string | null | undefined) => ` ${(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const says = (text: string | null | undefined, what: string) => what.length >= 4 && plain(text).includes(` ${what} `)
/** A road's own name: "Jalan Cochrane" → "cochrane", "Sultanah Bahiyah Highway" → "sultanah bahiyah". */
const roadName = (s: string | null | undefined) => plain(s).replace(/ (jalan|jln|lebuhraya|lebuh|lorong|persiaran|highway|expressway|road|street) /g, ' ').replace(/\b(jalan|jln|lebuhraya|lebuh|lorong|persiaran|highway|expressway|road|street)\b/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * A pin can be the wrong one (AEON Mall Kota Bharu's is in Kedah), so a state clash alone
 * replaces nothing. The address goes only when the site's name mentions the pin's road or
 * town and the address doesn't. An address on the pin's own road isn't wrong at all
 * ("Jalan Tun Razak … Royal Selangor Golf Club").
 */
export function judge(r: InventoryRecord, parts: Record<string, string> | null, state: string | null, rules: AddressRules | null): { wrong: boolean; replace: boolean } {
  const road = roadName(parts?.road), town = plain(parts?.city ?? parts?.town ?? parts?.village).trim()
  const wrong = wrongState(r.address, state, rules) && !says(r.address, road)
  const backs = (what: string) => says(r.name, what) && !says(r.address, what)
  return { wrong, replace: wrong && (backs(road) || (stateKey(town) !== stateKey(state) && backs(town))) }
}

const cache = new Map<string, { at: number; data: Record<string, AddressVerdict> }>()
export function addressVerdicts(country: string): Record<string, AddressVerdict> {
  const file = path.join(process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory'), `address-check-${country}.json`)
  try {
    const at = fs.statSync(file).mtimeMs, hit = cache.get(country)
    if (hit?.at === at) return hit.data
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, AddressVerdict>
    cache.set(country, { at, data })
    return data
  } catch { return {} }
}
/** Changes when the verdicts change, so cached pages refresh. */
export const addressStamp = (country: string) => { const v = addressVerdicts(country); return `${Object.keys(v).length}:${cache.get(country)?.at ?? 0}` }

/**
 * The map pin's state, from OpenStreetMap, for pins the API gave no state (Rif, 3 Dec 2026:
 * "Penang/Terengganu only"). The 30 Nov pull left 491 pins without one, nearly all in Penang
 * and Terengganu, so those sites showed without a pin or not at all. Only those two states;
 * a pin the API did place keeps the API's state (the KL / Selangor border stays as it is).
 * The district and area are the API's own earlier answer for the same pin (the 14 Nov pull
 * resolved every one of them, and agreed with OpenStreetMap on all 532 it looked up), so the
 * area names match the rest of the website. scripts/inventory-pin-states.ts (run by hand)
 * writes them to .inventory/pin-states-<country>.json; the website never asks OpenStreetMap.
 */
export const PIN_STATES: Record<string, string[]> = { malaysia: ['Pulau Pinang', 'Trengganu'] }
export type PinState = { adminLevel1Name: string; adminLevel2Name: string | null; adminLevel3Name: string | null }
const pinCache = new Map<string, { at: number; data: Record<string, PinState> }>()
function pinStates(country: string): Record<string, PinState> {
  const file = path.join(process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory'), `pin-states-${country}.json`)
  try {
    const at = fs.statSync(file).mtimeMs, hit = pinCache.get(country)
    if (hit?.at === at) return hit.data
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, PinState>
    pinCache.set(country, { at, data })
    return data
  } catch { return {} }
}
/** Changes when the pin states change, so cached pages refresh. */
export const pinStamp = (country: string) => { const v = pinStates(country); return `${Object.keys(v).length}:${pinCache.get(country)?.at ?? 0}` }

export function withPinState<T extends InventoryRecord>(country: string, r: T): T {
  const only = PIN_STATES[country]
  if (!only || r.resolved?.adminLevel1Name?.trim() || !r.geoms?.length) return r
  const k = pointKey(r), v = k ? pinStates(country)[k] : undefined
  if (!v || !only.includes(v.adminLevel1Name)) return r
  return { ...r, resolved: { ...(r.resolved ?? {}), adminLevel0Name: r.resolved?.adminLevel0Name ?? r.adminLevel0Name ?? null, ...v } }
}

/**
 * The record with its wrong address swapped for the pin's. Only for the exact address
 * and pin that were checked: a new API value, a staff correction or a moved pin wins,
 * and a site shown without a pin (no geoms) keeps its own address.
 */
export function withPinAddress<T extends InventoryRecord>(country: string, r: T): T {
  const v = addressVerdicts(country)[r.id]
  return v?.replace && v.line && v.address === (r.address ?? '').trim() && v.point === pointKey(r) ? { ...r, address: null, mapAddress: v.line } : r
}
