import 'server-only'

// Inventory pages: reading the snapshot `npm run inventory:pull` writes
// (scripts/inventory-pull.mjs). Pages never call the Inventory API directly —
// a country takes minutes to pull — so the daily job refreshes these files and
// every page reads them. Server only: the files carry prices for the estimate.

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import type { InventoryRecord, PublicSite } from './types'

export type SnapshotIndex = {
  source?: string
  staging?: boolean
  updatedAt?: string
  countries: Record<string, { name: string; sites: number; staging?: boolean; pulledAt?: string }>
}
export type CountrySnapshot = { country: string; slug: string; source: string; staging: boolean; pulledAt: string; records: InventoryRecord[] }

const dir = () => process.env.INVENTORY_SNAPSHOT_DIR || path.join(process.cwd(), '.inventory')

/**
 * The file as written by the pull, else its gzipped copy in .inventory-server/
 * (scripts/inventory-pack.mjs). The deployed server carries only the packed copies: Amplify
 * caps an SSR bundle at 220 MiB, and the raw country files passed it once Vietnam was
 * added (16 Dec 2026).
 */
const packedDir = () => path.join(process.cwd(), '.inventory-server')
function onDisk(file: string): { file: string; gz: boolean; mtime: number } | null {
  for (const [f, gz] of [[file, false], [path.join(packedDir(), `${path.basename(file)}.gz`), true]] as const) {
    try { return { file: f, gz, mtime: fs.statSync(f).mtimeMs } } catch { /* try the next */ }
  }
  return null
}

// Re-read a file only when it changes on disk, so a fresh pull shows without a restart.
const memo = new Map<string, { mtime: number; value: unknown }>()
function readJson<T>(file: string): T | null {
  try {
    const found = onDisk(file)
    if (!found) return null
    const hit = memo.get(found.file)
    if (hit && hit.mtime === found.mtime) return hit.value as T
    const raw = fs.readFileSync(found.file)
    const value = JSON.parse((found.gz ? zlib.gunzipSync(raw) : raw).toString('utf8')) as T
    memo.set(found.file, { mtime: found.mtime, value })
    return value
  } catch {
    return null
  }
}

/**
 * Data pulled from the staging API is never live, whatever flag the file carries: a hand-marked
 * copy must not switch inventory on at movingwalls.com (30 Nov 2026). INVENTORY_SHOW_AS_LIVE=1
 * is for previewing the live look on a developer's machine; never set it on a server.
 */
const isStaging = (f: { staging?: boolean; source?: string }) =>
  !!f.staging || (/-stg\./.test(f.source ?? '') && process.env.INVENTORY_SHOW_AS_LIVE !== '1')

export const snapshotIndex = (): SnapshotIndex | null => {
  const i = readJson<SnapshotIndex>(path.join(dir(), 'index.json'))
  return i && { ...i, staging: isStaging(i) }
}

export function countrySnapshot(countrySlug: string): CountrySnapshot | null {
  if (!/^[a-z0-9-]+$/.test(countrySlug)) return null
  const s = readJson<CountrySnapshot>(path.join(dir(), `${countrySlug}.json`))
  return s && { ...s, staging: isStaging(s) }
}

/** Changes whenever a country's file is re-pulled; used to key derived caches. */
export function snapshotVersion(countrySlug: string): number {
  return onDisk(path.join(dir(), `${countrySlug}.json`))?.mtime ?? 0
}

/** English site names for a country (scripts/inventory-names.mjs), { original: english }. Empty until translated. */
export function englishNames(countrySlug: string): Record<string, string> {
  if (!/^[a-z0-9-]+$/.test(countrySlug)) return {}
  return readJson<Record<string, string>>(path.join(dir(), `names-en-${countrySlug}.json`)) ?? {}
}

/**
 * A country's public sites worked out during the build (scripts/inventory-prebuild.ts), so a fresh
 * server never parses the raw snapshot on a visitor's request: Vietnam's 53,000 records took 18 s
 * on staging (17 Dec 2026). Used only while `key` still matches (source.ts prebuiltKey); prices
 * stay on the server like the snapshot itself.
 */
export type Prebuilt = { key: string; priceKey: string; sites: PublicSite[]; prices: Record<string, { monthly: number; currency?: string | null }> }
export function prebuiltSites(countrySlug: string): Prebuilt | null {
  if (!/^[a-z0-9-]+$/.test(countrySlug)) return null
  return readJson<Prebuilt>(path.join(packedDir(), `sites-${countrySlug}.json`))
}
