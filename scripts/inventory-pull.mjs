// Pull the Inventory API into a local snapshot the website reads.
//
//   npm run inventory:pull                 every country the API has sites in
//   npm run inventory:pull -- malaysia     one or more countries (name or slug)
//
// Why a snapshot and not a live call per page: one country is ~115 pages of
// 100 records and takes minutes to pull (Malaysia staging, 13 Nov 2026: 206 s
// with 8 requests in parallel), far too slow for a page view. The daily job
// runs this script, then the site builds from the files.
//
// Reads INVENTORY_API_URL and INVENTORY_API_KEY from the environment or
// .env.local. The key never leaves this process and is never printed.
// Output: .inventory/<country-slug>.json + .inventory/index.json (git-ignored:
// the files carry prices for the server-side estimate; the media owner is
// dropped here and never written).

import fs from 'node:fs'
import path from 'node:path'
import { translateNames } from './inventory-names.mjs'
import { fillAddresses } from './inventory-addresses.mjs'

const ROOT = process.cwd()
const OUT = process.env.INVENTORY_SNAPSHOT_DIR || path.join(ROOT, '.inventory')
const PAGE_SIZE = 100
const PARALLEL = 8
// Optional limits for a country too big to pull whole (India, 22 Dec 2026). Off unless set, per run:
//   INVENTORY_TYPES=digital   only digital sites (the API's type path 01)
//   INVENTORY_PHOTO_ONLY=1    drop sites without a photo before the map-point lookups; the pages hide them anyway
const TYPE_PATHS = { digital: ['01'] }[(process.env.INVENTORY_TYPES || '').toLowerCase()] ?? null
if (process.env.INVENTORY_TYPES && !TYPE_PATHS) { console.error(`INVENTORY_TYPES: only "digital" is known, got "${process.env.INVENTORY_TYPES}"`); process.exit(1) }
const PHOTO_ONLY = process.env.INVENTORY_PHOTO_ONLY === '1'
/** The same rule as needsPhoto() in src/lib/inventory/normalize.ts: a video is not a photo. */
const hasPhoto = r => !!r.thumbnailUrlOriginal?.trim() || !!r.thumbnailUrl?.trim() ||
  (r.medias ?? []).some(m => !!m.url && !/^video/i.test(m.mediaType ?? '') && !/\.(mp4|mov|webm|m4v)(\?|$)/i.test(m.url))

function env() {
  const file = path.join(ROOT, '.env.local')
  const vars = {}
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m) vars[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  }
  const url = process.env.INVENTORY_API_URL || vars.INVENTORY_API_URL || 'https://inventory-api-prd.movingwalls.com/api/v1'
  const key = process.env.INVENTORY_API_KEY || vars.INVENTORY_API_KEY
  if (!key) { console.error('INVENTORY_API_KEY is not set (environment or .env.local).'); process.exit(1) }
  return { url: url.replace(/\/+$/, ''), key }
}

const slugify = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const { url: BASE, key: KEY } = env()
const HEADERS = { Authorization: `ApiKey ${KEY}`, 'Content-Type': 'application/json', Accept: 'application/json' }

async function call(pathname, init = {}, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${BASE}${pathname}`, { ...init, headers: HEADERS, signal: AbortSignal.timeout(120_000) })
      if (res.ok) return res
      if (res.status < 500 && res.status !== 429) throw Object.assign(new Error(`${res.status} ${res.statusText} on ${pathname}`), { fatal: true })
      throw new Error(`${res.status} on ${pathname}`)
    } catch (e) {
      if (e.fatal || i >= tries) throw e
      await new Promise(r => setTimeout(r, 1000 * i * i))
    }
  }
}

/**
 * 'public', 'specific' or null. Since about 14 Dec 2026 the API has no `publication` field; it lists
 * `exposures: { public: [platforms], specific: [platforms] }` instead. Public = open to everyone on a
 * platform (Sandeep, 15 Dec 2026: "public means public to every[one]"); specific/private never shows.
 */
export function publicationOf(r) {
  if (typeof r.publication === 'string') return r.publication
  if (r.exposures?.public?.length) return 'public'
  if (r.exposures?.specific?.length) return 'specific'
  return null
}

/** Keep only what the website uses. The media owner is left behind on purpose. */
function slim(r) {
  const panels = (r.panels ?? []).map(p => ({
    pixelWidth: p.pixelWidth ?? null, pixelHeight: p.pixelHeight ?? null,
    physicalWidth: p.physicalWidth ?? null, physicalHeight: p.physicalHeight ?? null,
    screenCount: p.screenCount ?? null, orientation: p.orientation ?? null, supportsAudio: p.supportsAudio ?? null,
    cardinalDirection: p.cardinalDirection ?? null,
  }))
  const prices = (r.prices ?? []).map(p => ({
    currency: p.currency ?? null, daily: p.daily ?? null, monthly: p.monthly ?? null,
    cpm: p.cpm ?? null, cps: p.cps ?? null, durationSeconds: p.durationSeconds ?? null,
  }))
  return {
    id: r.id, referenceId: r.referenceId ?? null, name: r.name, description: r.description ?? null,
    typeName: r.typeName ?? null, displayFormatName: r.displayFormatName ?? null, size: r.size ?? null, scale: r.scale ?? null,
    classicFields: r.classicFields ? { illuminated: r.classicFields.illuminated ?? null } : null,
    digitalFields: r.digitalFields ? {
      spotDuration: r.digitalFields.spotDuration ?? null, spotsPerLoop: r.digitalFields.spotsPerLoop ?? null,
      loopDuration: r.digitalFields.loopDuration ?? null,
    } : null,
    venueTaxonomyName: r.venueTaxonomyName ?? null,
    venues: (r.venues ?? []).map(v => ({ name: v.name ?? null, path: v.path ?? null })),
    adminLevel0Name: r.adminLevel0Name ?? null, adminLevel1Name: r.adminLevel1Name ?? null,
    adminLevel2Name: r.adminLevel2Name ?? null, adminLevel3Name: r.adminLevel3Name ?? null,
    adminLevel4Name: r.adminLevel4Name ?? null,
    address: r.address ?? null, postalCode: r.postalCode ?? null, geoms: r.geoms ?? null,
    medias: (r.medias ?? []).map(m => ({ mediaType: m.mediaType ?? null, url: m.url ?? null })),
    thumbnailUrl: r.thumbnailUrl ?? null, thumbnailUrlOriginal: r.thumbnailUrlOriginal ?? null,
    status: r.status ?? null, publication: publicationOf(r), archived: r.archived ?? null,
    requiresContentApproval: r.requiresContentApproval ?? null,
    panels, prices,
    updatedAt: r.updatedAt ?? null,
  }
}

async function pullCountry(country) {
  // Server-side filter = the website's rule (Sandeep, 13 Nov 2026: active + public
  // are safe to show); archived sites are left out too. normalize.ts checks again.
  const body = JSON.stringify({ adminLevel0Ids: [country.id], status: 'active', publications: ['public'], archived: false, ...(TYPE_PATHS ? { typePaths: TYPE_PATHS } : {}) })
  const page = async n => {
    const res = await call(`/inventories/search?page=${n}&pageSize=${PAGE_SIZE}`, { method: 'POST', body })
    const rows = await res.json()
    return { rows: Array.isArray(rows) ? rows : rows.data ?? [], pages: Number(res.headers.get('X-Total-Pages') || 1) }
  }
  const first = await page(1)
  const rest = []
  const todo = Array.from({ length: Math.max(0, first.pages - 1) }, (_, i) => i + 2)
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let n = todo.shift(); n; n = todo.shift()) rest.push(...(await page(n)).rows)
  }))
  const seen = new Set()
  const all = [...first.rows, ...rest].filter(r => !seen.has(r.id) && seen.add(r.id))
  const kept = PHOTO_ONLY ? all.filter(hasPhoto) : all
  if (PHOTO_ONLY) console.log(`  ${kept.length} of ${all.length} sites have a photo`)
  return kept.map(slim)
}

/**
 * Where each map point really is, by the API's own GET /locations/resolve (Rif,
 * 14 Nov 2026: 15.5% of Malaysia's sites carry a wrong stored state; their point
 * and address agree elsewhere). The answer is attached to the record as
 * `resolved`; normalize.ts decides which place wins. Cached per point in
 * .inventory/resolved-<country>.json, so a daily pull only asks for new or moved
 * points (the first Malaysia run is ~6,000 points, ~15 minutes).
 */
async function resolvePoints(slug, rows) {
  const file = path.join(OUT, `resolved-${slug}.json`)
  const cache = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  // The staging build starts with no .inventory: the answers saved in the code
  // (src/data/map-places-<country>.json, place names per map point only) save it the first
  // ~50 minutes of lookups. Made from .inventory/resolved-<country>.json (8 Dec 2026); refresh the same way.
  const codeFile = path.join(ROOT, 'src', 'data', `map-places-${slug}.json`)
  if (fs.existsSync(codeFile)) {
    for (const [k, a] of Object.entries(JSON.parse(fs.readFileSync(codeFile, 'utf8')))) {
      if (!cache[k] || cache[k].error) cache[k] = { adminLevel0Name: a[0] ?? null, adminLevel1Name: a[1] ?? null, adminLevel2Name: a[2] ?? null, adminLevel3Name: a[3] ?? null }
    }
  }
  const keyOf = r => {
    const m = String(r.geoms?.[0] ?? '').match(/POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)/i)
    return m ? `${Number(m[2]).toFixed(6)},${Number(m[1]).toFixed(6)}` : null
  }
  const todo = [...new Set(rows.map(keyOf).filter(Boolean))].filter(k => !cache[k] || cache[k].error) // a failed check is tried again next pull
  if (todo.length) console.log(`  resolving ${todo.length} new map points…`)
  let done = 0
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let k = todo.shift(); k; k = todo.shift()) {
      const [lat, lng] = k.split(',')
      try {
        cache[k] = await (await call(`/locations/resolve?lat=${lat}&lng=${lng}`)).json()
      } catch (e) {
        cache[k] = { error: String(e.message).slice(0, 60) }
      }
      if (++done % 500 === 0) { fs.writeFileSync(file, JSON.stringify(cache)); console.log(`  ${done} resolved`) }
    }
  }))
  fs.writeFileSync(file, JSON.stringify(cache))
  for (const r of rows) {
    const hit = cache[keyOf(r)]
    r.resolved = hit && !hit.error ? {
      adminLevel0Name: hit.adminLevel0Name ?? null, adminLevel1Name: hit.adminLevel1Name ?? null,
      adminLevel2Name: hit.adminLevel2Name ?? null, adminLevel3Name: hit.adminLevel3Name ?? null,
    } : null
  }
  return rows
}

async function main() {
  const wanted = process.argv.slice(2).map(slugify).filter(Boolean)
  const countries = await (await call('/locations')).json()
  const chosen = wanted.length ? countries.filter(c => wanted.includes(slugify(c.name))) : countries
  if (wanted.length && chosen.length !== wanted.length) {
    const found = new Set(chosen.map(c => slugify(c.name)))
    console.error(`Not in the API's country list: ${wanted.filter(w => !found.has(w)).join(', ')}`)
    process.exit(1)
  }
  fs.mkdirSync(OUT, { recursive: true })
  const indexFile = path.join(OUT, 'index.json')
  const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : { countries: {} }
  const staging = /-stg\./.test(BASE)
  const queue = [...chosen]
  let failed = 0
  await Promise.all(Array.from({ length: wanted.length ? 1 : 4 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const slug = slugify(c.name), t = Date.now()
      try {
        const rows = await resolvePoints(slug, await pullCountry(c))
        // A pull where no site reads as public means the API's format changed again: keep the last
        // good snapshot rather than publish a country with no sites (14 Dec 2026, see publicationOf).
        if (rows.length && !rows.some(r => r.publication === 'public')) throw new Error(`none of ${rows.length} sites reads as public`)
        await translateNames(slug, rows)
        await fillAddresses(slug, rows)
        const file = path.join(OUT, `${slug}.json`)
        if (rows.length) {
          fs.writeFileSync(file, JSON.stringify({ country: c.name, slug, source: BASE, staging, pulledAt: new Date().toISOString(), records: rows }))
          index.countries[slug] = { name: c.name, sites: rows.length, staging, pulledAt: new Date().toISOString() }
        } else {
          if (fs.existsSync(file)) fs.rmSync(file)
          delete index.countries[slug]
        }
        if (rows.length || wanted.length) console.log(`${c.name}: ${rows.length} sites (${Math.round((Date.now() - t) / 1000)} s)`)
      } catch (e) {
        failed++
        console.error(`${c.name}: FAILED, previous snapshot kept (${e.message})`)
      }
    }
  }))
  index.source = BASE
  index.staging = staging
  index.updatedAt = new Date().toISOString()
  fs.writeFileSync(indexFile, JSON.stringify(index, null, 1))
  console.log(`Done: ${Object.keys(index.countries).length} countries with sites in ${path.relative(ROOT, OUT) || OUT}${staging ? ' (STAGING data: test inventory)' : ''}`)
  if (failed) process.exit(1)
}

main().catch(e => { console.error(e.message); process.exit(1) })
