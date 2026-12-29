// Inventory pages: turning API records into what a page may show, and the
// rules for which places get a page of their own. Pure — no fetching.

import { isTestReference } from '../../data/test-records'
import type { CityDistricts } from '../../data/place-names'
import type { InventoryRecord, LevelMap, PublicSite, PriceQuote } from './types'

export const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// ── Site names and links (Rif, 7 Dec 2026, Dinesh's SEO review) ─────────────────────────────
// The API's names are written by media owners: quotes, ALL CAPS, "X - X", directions, and cut
// off at a fixed length ("…, Bukit Damansara, Kual"). The public pages tidy them; staff pages
// keep the raw name. Rules, not lists: they hold for every country the API adds.

/** Short words kept in capitals inside an ALL CAPS name (road and transit acronyms). */
const KEEP_CAPS = /^(?:[A-Z]{1,3}\d*|\d+[A-Z]{1,3})$/
const SMALL = new Set(['and', 'of', 'the', 'to', 'at', 'in', 'on', 'by', 'for', 'from', 'ke', 'di', 'dan', 'near', 'opp'])
const titleWord = (w: string, i: number) => {
  if (KEEP_CAPS.test(w) && !SMALL.has(w.toLowerCase()) && !/^(?:ONE|TWO|NEW|OLD|BIG|SRI|SG|JLN|JL|TMN|LBH)$/.test(w)) return w
  const l = w.toLowerCase()
  return i > 0 && SMALL.has(l) ? l : l.replace(/(^|[-/(])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase())
}

/**
 * The name a public page shows. `places` are the site's own place names (area, city, state,
 * country): a last word that is only the start of one of them was cut off by the API and goes.
 */
/**
 * Media owners' own codes in a name (Rif, 17 Dec 2026: Vietnam's names not fit for launch), all
 * patterns seen in the Vietnam inventory:
 *   "Highlands Coffee Royal City B2|Tầng hầm B2, …"  → the part before "|" (after it if that is only a code)
 *   "Winmart+ - 31A Gò Dầu | AT2464_1920x1080_Video" → "Winmart+ - 31A Gò Dầu"
 *   "Halo Building Nui Thanh-GS-3257", "DA NANG CITY-BZ-96", "45A-B Truong Chinh-IL-37" → code dropped
 *   "… Thanh Khe_3705", "VINHOMES CENTRAL PARK - BLOCK C2 - ZONE B-961" → number dropped
 *   "WIN hLCD,HaNoi-QTayHo, WIN2032 Packexim 49-15 An Duong Vuong QTayHo HaNoi" → "Packexim 49-15 An Duong Vuong LCD Screen"
 *   "KTV KGG Class C Lá Đỏ 51 Le Thi Hong Gam" → "Karaoke Lá Đỏ 51 Le Thi Hong Gam"
 *   "WM+_HBH_444_Cu_Chinh_Lan_SAP_5373_LCD/WINMP-HOR-IND-5JHN75NR1" → "WinMart+ 444 Cu Chinh Lan LCD"
 */
const OWNER_CODE_COUNTRIES = new Set(['Vietnam'])

function ownerCodesOut(input: string): string {
  let s = input
  const code = (t: string) => !/\s/.test(t.trim()) && /\d/.test(t) && /^[A-Z0-9_.-]+$/i.test(t.trim())
  if (s.includes('|')) {
    const [left, ...rest] = s.split('|').map(x => x.trim())
    const right = rest.join(' ').trim()
    s = left && !code(left) ? left : right || left
  }
  s = s.replace(/\/[A-Z0-9]+(?:-[A-Z0-9]+){2,}$/, '') // "/WINMP-HOR-IND-5JHN75NR1"
  s = s.replace(/_\d+$/, '') // "…Thanh Khe_3705"
  s = s.replace(/\s*\d*\/?(?:[0-9A-F]{2}:){5}[0-9A-F]{2}\b/gi, '') // a device address: "1F Standee 10/00:03:2D:44:23:02"
  s = s.replace(/^[A-Z0-9]+(?:_[A-Z0-9]+)+\s+-\s+/, '') // "AK1_HCM_Q11 - 231 Lãnh Binh Thăng"
  if (s.includes('_')) {
    s = s.replace(/_/g, ' ') // "WM+_HBH_444_…", "Con_Cung - …"
    s = s.replace(/^(?:(?=[A-Z0-9]*[A-Z])[A-Z0-9]{5,}\s+)+/, '') // "CNCUN CKPCUFJWT So 96 …" → "So 96 …"
  }
  s = s.replace(/^WM\+\s+(?:[A-Z]{3}\s+)?/, 'WinMart+ ').replace(/\bSAP \d+\s*/, '')
  const lcd = s.match(/^(?:\w+\s+)?hLCD\s*,[^,]*,\s*[A-Z0-9]+\s+(?:LCD\d+\s+)?(.+)$/)
  if (lcd) s = `${lcd[1].replace(/(?:\s+(?:[QP][A-Z]\w+|Q\d+|HaNoi|HCM|HoChiMinh|DaNang|CanTho|HaiPhong))+\s*$/, '')} LCD Screen`
  s = s.replace(/^KTV\s+[A-Z]{3}\s+Class\s?[A-C]\s+(?:(?:Audio|Karaoke)\s+)?/, 'Karaoke ')
  s = s.replace(/\s*-\s*[A-Z]{2,3}-\s*\d+(?:\s*\([A-Z]{2}\))?(?=\s|$)/g, '').replace(/\s*\(CB\)$/, '') // "-GS-3257", "-GS- 1584", "Km19+350-BZ-43(CB)"
  s = s.replace(/(\D)-\d{2,5}$/, '$1').replace(/-\d{4,5}$/, '') // "-961", "2/9-2388" (not "49-15")
  return s.replace(/\s+/g, ' ').trim() || input
}

/**
 * India's names carry the media owner's codes on most sites (22 Dec 2026, 14,856 read by pattern):
 *   "RAJOURI GARDEN|181175", "Pride Green Field | e02ad806-3d42-…", "194268 | UDYOG PATH OPP ISBT" → the place
 *   "Suchak Hospital-EM742", "SV Legacy-BB70", "Post Office - Vasant Kunj-OSP-346" → code dropped
 *   "BB Lodha Primero" → "Lodha Primero"; "Kamla Mall - Lower Parel-121" → number dropped
 *   "Kolkata UTS/PRS,(DDIS UTS/PRS),555" (railway ticketing) → "Kolkata Ticket Counter"
 * Kept: "Sector-29", "Phase-2", "NH-48" and numbers after a space ("Tower 12").
 */
function indiaCodesOut(input: string): string {
  let s = input
  if (s.includes('|')) {
    const parts = s.split('|').map(x => x.trim()).filter(Boolean)
    const code = (t: string) => /^\d+$/.test(t) || /^[0-9a-f]{8}-[0-9a-f-]{9,}$/i.test(t)
    s = parts.filter(t => !code(t)).join(' - ') || input
  }
  s = s.replace(/\s*,?\s*\(DDIS UTS\/PRS\)\s*,?\s*\d*$/i, '').replace(/\bUTS\/PRS\b/i, 'Ticket Counter')
  s = s.replace(/\s*,?\s*\(pio\)\s*\d*$/i, '')
  s = s.replace(/\s*,\s*\d{6}(?:\s*-\s*\d+)?$/, '') // a postcode: "DLF Gardencity,600119-47"
  s = s.replace(/\s*[-–]\s*(?!NH|SH)[A-Z]{2,3}-?\d{1,5}$/i, '') // "-EM742", "-BB70", "-OSP-346", "-PH54"
  s = s.replace(/\)\s*pv\d+$/i, ')')
  if (!/\b(?:sector|sec|phase|block|gate|no|terminal|nh|sh|unit|platform|pf|tower|wing|floor|level|line|zone|plot|km)\s*[-–]\s*\d+$/i.test(s)) s = s.replace(/([^\d\s])\s*[-–]\s*\d{2,5}$/, '$1')
  s = s.replace(/\s*,\s*-\s*\d+$/, '') // "Opp. Palladium Mall,-2"
  s = s.replace(/^BB\s+(?=\S)/, '')
  return s.replace(/\s+/g, ' ').replace(/^[\s,–-]+|[\s,–-]+$/g, '') || input
}

export function displayName(raw: string, places: (string | null | undefined)[] = []): string {
  let s = raw.replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim()
  // Device names (Rif, 17 Dec 2026, half of Thailand's production sites): the place, a six-digit
  // device number, a kind and a serial: "Hat Yai111121Category signage06BC20251459",
  // "Samrong 2114001Kiosk06BC202515E3" → "Hat Yai Digital Signage", "Samrong 2 Kiosk".
  const device = s.match(/^(.*?)\s*\d{6}\s*(category signage|tv signage|signage|kiosk)\s*[0-9a-f]{8,}$/i)
  if (device) {
    const kind = /tv/i.test(device[2]) ? 'TV Screen' : /kiosk/i.test(device[2]) ? 'Kiosk' : 'Digital Signage'
    s = device[1].replace(/[\s,/(–-]+$/, '').trim()
    s = s ? `${s} ${kind}` : kind
  }
  // Vietnam only: the same patterns are real names elsewhere ("Taxi-32" in Singapore).
  if (places.some(p => p && OWNER_CODE_COUNTRIES.has(p))) s = ownerCodesOut(s)
  if (places.includes('India')) s = indiaCodesOut(s)
  // "Giant Sri Manja 1 - Giant Sri Manja 1" → once.
  const halves = s.split(/\s+[-–]\s+/)
  if (halves.length === 2 && halves[0].trim().toLowerCase() === halves[1].trim().toLowerCase()) s = halves[0].trim()
  // A last word cut off mid-place ("Kual" of Kuala Lumpur).
  const words = places.filter(Boolean).flatMap(p => p!.toLowerCase().split(/[^a-z0-9]+/)).filter(w => w.length > 3)
  const m = s.match(/[\s,]+([A-Za-z]{2,})\s*$/)
  if (m && words.some(w => w !== m[1].toLowerCase() && w.startsWith(m[1].toLowerCase()))) s = s.slice(0, m.index).trim()
  s = s.replace(/[\s,–-]+$/, '')
  // ALL CAPS (no lower-case letter at all) → title case, keeping short acronyms.
  if (!/[a-z]/.test(s) && /[A-Z]{4}/.test(s)) s = s.split(' ').map(titleWord).join(' ')
  return s || raw.trim()
}

/** Direction words that say where a board faces, not what it is: left out of the link. */
const FILLER = new Set(['in', 'front', 'of', 'the', 'opposite', 'opp', 'near', 'next', 'to', 'beside', 'behind', 'along', 'facing', 'towards', 'toward', 'from', 'at', 'and', 'a', 'an', 'before', 'after', 'by', 'di', 'persimpangan', 'ke', 'menghala', 'dari', 'hadapan', 'depan', 'berhampiran', 'sebelum', 'selepas', 'arah', 'dan', 'site', 'traffic', 'direction', 'headed', 'heading', 'junction', 'with'])
export const SLUG_WORDS = 6

/**
 * A site's link: at most six words of its name and about 40 characters, without direction words,
 * repeats, or the city and country the link already names, then its reference code.
 */
export function siteSlug(name: string, code: string, places: (string | null | undefined)[] = []): string {
  const placeWords = new Set(places.filter(Boolean).flatMap(p => slugify(p!).split('-')))
  const seen = new Set<string>()
  const all = slugify(name).split('-').filter(w => w && !FILLER.has(w) && !seen.has(w) && seen.add(w))
  // Place words go only if enough of the name is left to say which site it is.
  const own = all.filter(w => !placeWords.has(w))
  const words = own.length >= 2 ? own : all
  let body = ''
  for (const w of words.slice(0, SLUG_WORDS)) { if (body && body.length + w.length + 1 > 40) break; body = body ? `${body}-${w}` : w }
  body ||= slugify(name).split('-').slice(0, SLUG_WORDS).join('-')
  return code ? `${body}-${code}` : body
}

/** The words a title needs from a long name: no leading direction ("In front of"), cut at a bracket or comma. */
export function shortName(name: string, max = 40): string {
  let s = name.replace(/_+/g, ' ').replace(/^(?:in front of|in front|opposite of|opposite|opp\.?|near(?:by)?|next to|beside|facing|along|at|di persimpangan|di hadapan|di depan|berhampiran)\s+(?:the\s+)?/i, '')
  s = s.charAt(0).toUpperCase() + s.slice(1)
  // Cut at a bracket, comma or dash only when what is left still says something (not "LDP").
  const head = s.split(/\s*[(,;]|\s+[-–/]\s+/)[0].trim()
  if (s.length > max && head.length >= Math.min(14, max)) s = head
  if (s.length > max) s = s.slice(0, max + 1).replace(/\s+\S*$/, '')
  // One long word ("…/00:03:2D:44:22:BB") has no space to cut at.
  if (s.length > max) s = s.slice(0, max)
  // Never end on a joining word or a half pair: "From Seremban Museum to", "Jalan Syed Putra / Jalan".
  for (let i = 0; i < 3; i++) s = s.replace(/[\s,/&–-]+$/, '').replace(/\s+(?:to|from|and|at|of|the|near|opp\.?|opposite|next|in|on|by|di|ke|dan|jalan|jln|[\/&–-])$/i, '')
  return s.replace(/[\s,/&–-]+$/, '') || name.slice(0, max)
}

/**
 * The site page title, about 60 characters: short name, "Digital Billboard" or "Billboard", and one
 * place (the area when it has its own, else the city). The page heading keeps the full name.
 */
export function siteTitle(s: { name: string; format?: string | null; areaName: string; cityName: string; areaSlug: string; citySlug: string; title?: string }, tag?: string): string {
  if (s.title && !tag) return s.title
  const kind = /digital|led/i.test(s.format ?? '') ? 'Digital Billboard' : 'Billboard'
  const place = s.areaSlug === s.citySlug || s.areaName.toLowerCase() === s.cityName.toLowerCase() ? s.cityName : s.areaName
  // tag: the site number ("#0123"), added by withTitle when another site would get the same title.
  const end = `${tag ? ` ${tag}` : ''} | Moving Walls`
  // The site's own words come first (Dinesh, 8 Dec 2026: "Jalan Bukit Digital Billboard" lost
  // "Bintang"): before any name word goes, "Digital" goes, then the place when the name has it.
  const full = shortName(s.name, 48)
  const named = full.toLowerCase().includes(place.toLowerCase())
  const whole = (named ? [`${full} ${kind}${end}`, `${full} Billboard${end}`]
    : [`${full} ${kind}, ${place}${end}`, `${full} Billboard, ${place}${end}`, `${full} Billboard${end}`]).find(t => t.length <= TITLE_MAX)
  if (whole) return whole
  // The name is longer than the room: cut it, keeping the place only while the name keeps 24+ characters
  // (a numbered twin had become "California Digital Billboard, Mandaluyong #2865").
  const fit = (after: string) => shortName(s.name, Math.max(14, TITLE_MAX - after.length))
  const withPlace = named ? null : `${fit(` Billboard, ${place}${end}`)} Billboard, ${place}${end}`
  const bare = `${fit(` Billboard${end}`)} Billboard${end}`
  return withPlace && withPlace.length <= TITLE_MAX && withPlace.length - ` Billboard, ${place}${end}`.length >= 24 ? withPlace : bare
}
const TITLE_MAX = 70

/** "POINT(101.71 3.14)" → { lat: 3.14, lng: 101.71 } */
export function parsePoint(wkt: string | null | undefined): { lat: number; lng: number } | null {
  const m = String(wkt ?? '').match(/POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/i)
  if (!m) return null
  const lng = Number(m[1]), lat = Number(m[2])
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

const level = (r: InventoryRecord, n: number) =>
  (r as unknown as Record<string, string | null | undefined>)[`adminLevel${n}Name`]?.trim() || null

/**
 * Placeholder records the inventory team creates while testing. Patterns from the hygiene scan of 14 Nov
 * (mw-inventory-hygiene/REPORT.md): "TEST - …", "DisplayInventory1016b34",
 * "Import Classic…/Import Digital 2026-09-30…", "QA THIS IS MY DATA 23",
 * "FLEET CLASSIC CHECK", "Classic Check 7508", "test123", "… qa …", "digital invnetory", "single board", and names ending in a random hex code ("Kelantan Rive1d562").
 * "Untitled" as a word is a placeholder too ("Himmatnagar Untitled Advertising", India, Rif 28 Dec 2026).
 * Keep this pattern the same as the scan's (skills/inventory-hygiene/scripts/scan.py).
 */
export const TEST_NAME = /^\s*(.*\buntitled\b|test(\b|\d)|displayinventory[0-9a-f]+\s*$|import (classic|digital)\b|qa\b|sample\b|dummy\b|.*\bcheck\b\s*\d*\s*$|.*\b(qa|invnetory)\b|single board\b|tes[a-z]\s*-|trasntic\b|.*\buat\d*\b|.*\btest\b|.*(\b|_)testing([\d_]|\b(?!.*\b(mall|plaza|park|centre|center|tower|station)\b))|test(inventory|july)|.*[a-z](?=[0-9a-f]*\d)[0-9a-f]{5,6}\s*$)/i
export const isTestRecord = (r: InventoryRecord) => TEST_NAME.test(r.name ?? '') || isTestReference(r.referenceId)

/**
 * Only active, public, unarchived sites ever reach the website (Sandeep, 13 Nov
 * 2026: status active + publication public are safe to show). "specific" means
 * shown to chosen agencies only, so it stays off the public site.
 */
export const isPublishable = (r: InventoryRecord) =>
  (r.status ?? '').toLowerCase() === 'active' && (r.publication ?? '').toLowerCase() === 'public' &&
  r.archived !== true && !isTestRecord(r)

/** Images only: the API marks photos "asset" or "thumbnail" (older data "image"); videos are left out. */
const isImage = (m: { mediaType?: string | null; url?: string | null }) =>
  !!m.url && !/^video/i.test(m.mediaType ?? '') && !/\.(mp4|mov|webm|m4v)(\?|$)/i.test(m.url)

const metres = (n: number) => `${Number(n.toFixed(2))}m`

/**
 * "4.5m × 9m": the first panel's measurements, else the record's own size when
 * it is a measurement. The API's `size` is a class code ("xs", "l",
 * "medium-cinema"), which would read as nonsense on a page.
 */
function sizeOf(r: InventoryRecord): string | null {
  const p = r.panels?.find(x => x.physicalWidth && x.physicalHeight)
  if (p) return plausibleSize(r, p.physicalWidth!, p.physicalHeight!) ? `${metres(p.physicalWidth!)} × ${metres(p.physicalHeight!)}` : null
  return r.size && /\d/.test(r.size) ? r.size.trim() : null
}

/**
 * A size worth showing (hygiene scan, 14 Nov 2026: 855 implausible sizes in
 * Malaysia, e.g. 40 m × 60 m office screens, and 79 with pixel counts typed
 * into metres, 1920 m × 1080 m). Not plausible → no size shown, never a wrong one.
 * Indoor = a venue that isn't under "Outdoor". Same limits as the hygiene scan.
 */
export function plausibleSize(r: InventoryRecord, w: number, h: number): boolean {
  const px = r.panels?.find(x => x.pixelWidth && x.pixelHeight)
  if (Math.max(w, h) >= 300 || (px && Math.round(w) === px.pixelWidth && Math.round(h) === px.pixelHeight)) return false
  // India's owners often type feet into the metres field (22 Dec 2026: "20m × 20m" over a screen that is
  // 20 ft in its photo). Over 10 m, or pixels more than 12 mm apart, it can't be told from feet: no size.
  if (level(r, 0) === 'India' && (Math.max(w, h) > 10 || (px && w / px.pixelWidth! > 0.012))) return false
  const top = (r.venues?.find(v => v.name)?.name ?? r.venueTaxonomyName?.split('>')[0] ?? '').trim().toLowerCase()
  const indoor = !!top && top !== 'outdoor'
  return !((indoor && Math.max(w, h) > 10) || Math.max(w, h) > 100 || Math.min(w, h) < 0.1)
}

/** Screen specs from the API's panels, over anything the record already carries. */
function specsOf(r: InventoryRecord): InventoryRecord['specs'] {
  const panels = r.panels ?? []
  const px = panels.find(p => p.pixelWidth && p.pixelHeight)
  if (!px && !panels.length) return r.specs ?? null
  const screens = panels.reduce((n, p) => n + (p.screenCount ?? 1), 0)
  return {
    ...(r.specs ?? {}),
    resolution: px ? `${px.pixelWidth} px × ${px.pixelHeight} px` : r.specs?.resolution ?? null,
    panels: panels.length || null,
    screens: screens || null,
    contentApproval: r.requiresContentApproval ?? r.specs?.contentApproval ?? null,
  }
}

/**
 * The public face of a site. The media owner and prices are left behind here
 * on purpose (owner, 26 Oct 2026: owner names never shown; prices only behind
 * the newsletter sign-up), so they can't leak into a page.
 */
// Same rule as weakAddress in scripts/inventory-addresses.mjs: keep the two in sync.
const STREET = /\b(jalan|jln|lebuh(raya)?|lorong|persiaran|road|rd|street|st|avenue|highway|hwy|expressway|expy|link|elite|ah\d+|usj\s?\d+|lingkaran|km\s?\d|km\d|ft\s?\d|e\d+|mrr\s?\d|ldp|kesas|sprint|npe|duke|dash|smart|precinct|presint|ss\s?\d+|seksyen|section|taman|bandar|kampung|kg|plaza|mall|tower|menara|building|wisma|station|stesen|sentral|lrt|mrt|airport|near|@|no\.?\s?\d)/i
/** An address with no street in it: empty, "transit", "Malaysia", or only a postcode and town. */
export const weakAddress = (a: string | null | undefined) => { const t = (a ?? '').trim(); return !t || (t.length < 40 && !STREET.test(t)) }
/** A single word that is no address at all ("transit", "Malaysia", "test"). */
const junkAddress = (a: string) => !/[\s,\d]/.test(a.trim())

/**
 * The address a page shows (Rif, 14 Nov 2026: the full address has to be there).
 * The API's when it names a street; else OpenStreetMap's for a trusted map point;
 * else whatever the API has, unless it is a single word.
 */
export function addressOf(r: InventoryRecord, trustedPoint: boolean): { text: string | null; fromMap: boolean } {
  const api = r.address?.trim() || null
  if (api && !weakAddress(api)) return { text: api, fromMap: false }
  if (trustedPoint && r.mapAddress?.trim()) return { text: r.mapAddress.trim(), fromMap: true }
  return { text: api && !junkAddress(api) ? api : null, fromMap: false }
}

export function toPublicSite(r: InventoryRecord, levels: LevelMap): PublicSite | null {
  // The address decides the place (Rif, 11 Nov 2026: never drop inventory over naming).
  // City: the configured level, else the nearest filled level above it. Area: the
  // configured level, else the next one down, else the city itself.
  const countryName = level(r, 0)
  const up = [levels.city, levels.city - 1, levels.city - 2, levels.city - 3].filter(n => n >= 1)
  const down = [levels.area, levels.area + 1, levels.area + 2].filter(n => n <= 4 && n > levels.city)
  const cityName = up.map(n => level(r, n)).find(Boolean) ?? null
  const areaName = down.map(n => level(r, n)).find(Boolean) ?? cityName
  if (!countryName || !cityName || !areaName || !r.name?.trim()) return null
  const point = parsePoint(r.geoms?.[0])
  // The thumbnail's full-size original first (it is the photo the media owner
  // chose), then the rest; the small `tn_` copy only when nothing else exists.
  const media = (r.medias ?? []).filter(isImage)
  const photos = [
    ...(r.thumbnailUrlOriginal ? [r.thumbnailUrlOriginal] : []),
    ...media.filter(m => (m.mediaType ?? '').toLowerCase() === 'thumbnail').map(m => m.url as string),
    ...media.map(m => m.url as string),
    ...(r.thumbnailUrl && !r.thumbnailUrlOriginal && !media.length ? [r.thumbnailUrl] : []),
  ].filter((u, i, a) => a.indexOf(u) === i)
  const d = r.digitalFields
  const where = addressOf(r, !!point)
  const code = (slugify(r.referenceId || r.id).split('-').pop() ?? '').slice(-6)
  // A name that is only a code ("E10-619-40271", a third of Thailand) says nothing to a reader:
  // the page names the site by its kind and area instead (Rif, 17 Dec 2026). Staff pages keep the code.
  const tidy = displayName(r.name, [areaName, cityName, level(r, 1), countryName])
  const name = /^[A-Z]{0,3}\d+(?:[-/.][A-Z]{0,3}\d+)+$/i.test(tidy)
    ? `${/classic|static/i.test(r.typeName ?? '') ? 'Billboard' : 'Digital Screen'} in ${areaName}` : tidy
  return {
    id: r.id,
    // A short name for search, plus a stable code so two sites with the same name never collide.
    slug: siteSlug(name, code, [cityName, level(r, 1), countryName]),
    // The link before 7 Dec 2026 (whole raw name), so old links redirect to the new one.
    oldSlug: `${slugify(r.name)}-${code}`,
    name,
    description: r.description?.trim() || null,
    format: r.typeName ?? null,
    displayFormat: r.displayFormatName ?? null,
    size: sizeOf(r),
    illuminated: r.classicFields?.illuminated ?? null,
    digital: d && (d.spotDuration || d.spotsPerLoop || d.loopDuration)
      ? { spotSeconds: d.spotDuration ?? null, spotsPerLoop: d.spotsPerLoop ?? null, loopSeconds: d.loopDuration ?? null } : null,
    // The API sends the venue as a path ("Outdoor > Billboards > Highway"); pages show its last part.
    venueType: (r.venueTaxonomyName ?? r.venues?.filter(v => v.name).at(-1)?.name ?? null)?.split('>').pop()?.trim() || null,
    countryName, countrySlug: slugify(countryName),
    cityName, citySlug: slugify(cityName),
    areaName, areaSlug: slugify(areaName),
    address: where.text,
    addressFromMap: where.fromMap,
    lat: point?.lat ?? null, lng: point?.lng ?? null,
    photos,
    audience: r.audience ?? null,
    specs: specsOf(r) ?? null,
    sample: !!r.sample,
  }
}

export function toPriceQuote(r: InventoryRecord): PriceQuote | null {
  const p = (r.prices ?? []).find(x => x.daily != null || x.monthly != null)
  if (!p) return null
  return { siteId: r.id, currency: p.currency ?? '', daily: p.daily ?? null, monthly: p.monthly ?? null }
}

/** A country's address vocabulary: state names as addresses write them, and postcode prefix → state. */
export type AddressRules = { states: Record<string, string[]>; postcodes: [number, number, string][] }

/** The state an address names (its last state name, a non-capital one first), else its 5-digit postcode's state. */
export function addressState(address: string | null | undefined, rules: AddressRules): string | null {
  const a = (address ?? '').toLowerCase()
  if (!a) return null
  const named = Object.entries(rules.states).filter(([, names]) => names.some(n => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(a))).map(([st]) => st)
  if (named.length) return named.filter(s => s !== 'Kuala Lumpur').at(-1) ?? named.at(-1)!
  const pc = a.match(/\b(\d{5})\b/)
  if (!pc) return null
  const n = Number(pc[1].slice(0, 2))
  return rules.postcodes.find(([lo, hi]) => n >= lo && n <= hi)?.[2] ?? null
}

export type PlaceSource = 'point' | 'stored' | 'no-point'

/**
 * Which address levels to trust for a site (Rif, 14 Nov 2026: 1,121 of 7,231
 * Malaysia sites carry a stored state their own map point and address
 * contradict; see mw-inventory-hygiene/REPORT.md). The map point, resolved by
 * the API itself at pull time, wins, as in the industry (Place Exchange
 * corrects city/country from lat/lng). One exception: when the address
 * confirms the stored state and contradicts the point, the pin is the thing
 * that's wrong, so the stored levels stay. No resolved point: stored levels.
 * Never drops a site.
 */
/**
 * One spelling per state. The API changed its own between pulls ("Pulau Pinang" became "Penang",
 * "Trengganu" became "Terengganu", Nov 2026); two spellings of one state must not count as a
 * disagreement. The spellings are the ones the address rules already list.
 */
export function oneStateName(r: InventoryRecord, rules?: AddressRules | null): InventoryRecord {
  if (!rules) return r
  const canon = (n: string | null | undefined) => {
    const t = n?.trim().toLowerCase()
    return t ? Object.entries(rules.states).find(([k, names]) => k.toLowerCase() === t || names.includes(t))?.[0] ?? n : n
  }
  const s = canon(r.adminLevel1Name), p = canon(r.resolved?.adminLevel1Name)
  if (s === r.adminLevel1Name && p === r.resolved?.adminLevel1Name) return r
  return { ...r, adminLevel1Name: s, resolved: r.resolved ? { ...r.resolved, adminLevel1Name: p } : r.resolved }
}

export function trustedLevels(r0: InventoryRecord, address?: AddressRules | null): { record: InventoryRecord; source: PlaceSource } {
  const r = oneStateName(r0, address)
  const p = r.resolved
  if (!p?.adminLevel1Name) return { record: r, source: 'no-point' }
  // A point in another country (or the sea) is a broken pin: keep the stored place.
  if (p.adminLevel0Name && r.adminLevel0Name && p.adminLevel0Name.trim() !== r.adminLevel0Name.trim()) return { record: r, source: 'stored' }
  const stored = r.adminLevel1Name?.trim() || null
  if (address && stored && stored !== p.adminLevel1Name) {
    const said = addressState(r.address, address)
    if (said === stored) return { record: r, source: 'stored' }
  }
  return {
    record: { ...r, adminLevel0Name: p.adminLevel0Name ?? r.adminLevel0Name, adminLevel1Name: p.adminLevel1Name, adminLevel2Name: p.adminLevel2Name ?? null, adminLevel3Name: p.adminLevel3Name ?? null, adminLevel4Name: null },
    source: 'point',
  }
}

/** An outdoor site: its venue sits under "Outdoor". */
export const isOutdoorRecord = (r: InventoryRecord) =>
  (r.venues?.find(v => v.name)?.name ?? r.venueTaxonomyName?.split('>')[0] ?? '').trim().toLowerCase() === 'outdoor'

/**
 * Map points that look like defaults: the same exact point on 3 or more real
 * sites. Fine for screens inside one mall; for an outdoor site it means the pin
 * was never set (Malaysia, 14 Nov: one point carried 102 "Classic Check" records).
 */
export function defaultPins(records: InventoryRecord[]): Set<string> {
  const n = new Map<string, number>()
  for (const r of records) { const g = r.geoms?.[0]; if (g && !isTestRecord(r)) n.set(g, (n.get(g) ?? 0) + 1) }
  return new Set([...n.entries()].filter(([, c]) => c >= 3).map(([g]) => g))
}

export type Display = 'show' | 'no-pin' | 'hold'
export const HOLD_REASONS = {
  'no-tiebreak': 'Stored state and map point disagree, and there is no address to decide',
  'single-signal': 'Only the stored state: the pin is a shared default and there is no address',
  'three-way': 'Stored state, map point and address all disagree',
  'missing-photo': 'No photo',
} as const

/**
 * A site needs a photo to be on the website, indoor or outdoor (Rif, 30 Nov 2026:
 * Street View cancelled; "anything without a photo don't pull"). It stays in the
 * staff dashboard so onboarding can add one. A video or an empty link is not a photo:
 * the same test toPublicSite uses for what it shows.
 */
export const needsPhoto = (r: InventoryRecord) =>
  !(r.medias ?? []).some(isImage) && !r.thumbnailUrlOriginal?.trim() && !r.thumbnailUrl?.trim()
export type HoldReason = keyof typeof HOLD_REASONS

/**
 * The display bar (Rif, 14 Nov 2026): a site shows only when at least two of
 * its three location signals agree: the stored state, the map point (resolved
 * by the API at pull time) and the address (state name or postcode).
 *   - point agrees with stored or address → show, placed by the point
 *   - stored and address agree, point wrong or a shared default pin
 *     (`defaultPin`: an outdoor site on a point 3+ sites share) → show without
 *     a pin: listed under its stored place, no map pin, no site page
 *   - otherwise → hold, off the website, for onboarding to fix
 * Malaysia, 14 Nov: 6,761 of 7,047 real sites show (146 without a pin), 286 held.
 * A place staff corrected skips this (see source.ts).
 */
export function placementOf(r0: InventoryRecord, address: AddressRules | null, defaultPin: boolean): { record: InventoryRecord; display: Display; reason: HoldReason | null; source: PlaceSource } {
  const r = oneStateName(r0, address)
  const S = r.adminLevel1Name?.trim() || null
  const res = r.resolved
  const inCountry = !res?.adminLevel0Name || !r.adminLevel0Name || res.adminLevel0Name.trim() === r.adminLevel0Name.trim()
  const P = !defaultPin && inCountry && r.geoms?.length ? res?.adminLevel1Name ?? null : null
  const A = address ? addressState(r.address, address) : null
  const byPoint = (): InventoryRecord => ({ ...r, adminLevel0Name: res?.adminLevel0Name ?? r.adminLevel0Name, adminLevel1Name: P, adminLevel2Name: res?.adminLevel2Name ?? null, adminLevel3Name: res?.adminLevel3Name ?? null, adminLevel4Name: null,
    // The stored levels, for mapCities where the point names only the region (levelOf).
    stored: { adminLevel1Name: r.adminLevel1Name ?? null, adminLevel2Name: r.adminLevel2Name ?? null, adminLevel3Name: r.adminLevel3Name ?? null } } as InventoryRecord)
  if (P && (P === S || P === A)) return { record: byPoint(), display: 'show', reason: null, source: 'point' }
  if (S && A && S === A) return { record: { ...r, geoms: [] }, display: 'no-pin', reason: null, source: 'stored' }
  // No address table for this country: nothing to break a tie, so keep the old rule (point, else stored).
  if (!address) return P ? { record: byPoint(), display: 'show', reason: null, source: 'point' } : { record: r, display: S ? 'show' : 'hold', reason: S ? null : 'single-signal', source: P ? 'point' : 'stored' }
  const reason: HoldReason = P && !A ? 'no-tiebreak' : !P && !A ? 'single-signal' : 'three-way'
  return { record: r, display: 'hold', reason, source: P ? 'point' : 'stored' }
}


/** A big city from the country guide: its own page instead of (part of) its state. */
export type BigCity = { name: string; lat: number; lng: number; state: string | null }

export type PlaceRules = {
  stateLevel: 1 | 2
  names: Record<string, string>
  bigCities: BigCity[]
  radiusKm: number
}

/**
 * The English name the website uses for an address name. A numbered mukim
 * ("Mukim 12 (Bayan Lepas)") is shown by the place name in its brackets.
 */
export const placeName = (name: string, names: Record<string, string>) =>
  names[name] ?? name.match(/^Mukim\s+\d+\s*\((.+)\)\s*$/i)?.[1]?.trim() ?? name

/**
 * Which place page a site belongs to, under a country's place rules
 * (src/data/place-names.ts): a big city that shares its state's name takes the
 * whole state; another big city takes the sites near its point in its own
 * state; everything else stays with its state. Inside a city the area is the
 * neighbourhood level (mukim), inside a state the district.
 */
export function placeOf(r: InventoryRecord, s: PublicSite, rules: PlaceRules): PublicSite {
  const raw = level(r, rules.stateLevel)
  if (!raw) return s
  const state = placeName(raw, rules.names), stateSlug = slugify(state)
  let city = rules.bigCities.find(c => slugify(c.name) === stateSlug) ?? null
  if (!city && s.lat != null && s.lng != null) {
    let best = rules.radiusKm
    for (const c of rules.bigCities) {
      if (c.state !== state) continue
      const km = distanceKm({ lat: s.lat, lng: s.lng }, c)
      if (km <= best) { city = c; best = km }
    }
  }
  const place = city?.name ?? state, placeSlug = slugify(place)
  // A state's area is never named after one of the big cities (Johor's sites just outside
  // Johor Bahru are named by their own mukim, not "Johor Bahru" again).
  const bigSlugs = rules.bigCities.map(c => slugify(c.name))
  const order = city ? [rules.stateLevel + 2, rules.stateLevel + 3, rules.stateLevel + 1] : [rules.stateLevel + 1, rules.stateLevel + 2, rules.stateLevel + 3]
  const areaRaw = order.filter(n => n <= 4).map(n => level(r, n))
    .find((n): n is string => !!n && !/^mukim\s+\d+\s*$/i.test(n.trim()) && ![placeSlug, stateSlug, ...bigSlugs].includes(slugify(placeName(n, rules.names)))) ?? place
  const area = placeName(areaRaw, rules.names)
  return { ...s, cityName: place, citySlug: placeSlug, areaName: area, areaSlug: slugify(area) }
}

/**
 * A country's place rules (src/data/place-names.ts) with its big cities from
 * the approved country guide. Each big city's state is the one most sites
 * within 5 km of its point are in, so a city only ever takes sites from its
 * own state.
 */
export function buildPlaceRules(
  plan: { stateLevel: 1 | 2; names: Record<string, string>; bigCityRadiusKm: number },
  guideCities: { name: string; lat?: number | null; lng?: number | null }[],
  kept: { r: InventoryRecord; s: PublicSite }[],
): PlaceRules {
  const stateOf = (r: InventoryRecord) => { const raw = level(r, plan.stateLevel); return raw ? placeName(raw, plan.names) : null }
  const bigCities = guideCities
    .filter((c): c is { name: string; lat: number; lng: number } => !!c.name && typeof c.lat === 'number' && typeof c.lng === 'number')
    .map(c => {
      const near = new Map<string, number>()
      for (const { r, s } of kept) {
        if (s.lat == null || s.lng == null || distanceKm({ lat: s.lat, lng: s.lng }, c) > 5) continue
        const st = stateOf(r)
        if (st) near.set(st, (near.get(st) ?? 0) + 1)
      }
      const state = [...near.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
      return { name: c.name, lat: c.lat, lng: c.lng, state }
    })
  return { stateLevel: plan.stateLevel, names: plan.names, bigCities, radiusKm: plan.bigCityRadiusKm }
}

/** A named place with a map point: the area cards a city guide already carries. */
export type AreaAnchor = { name: string; lat: number; lng: number }

/** How far from an area's point a site still counts as in it. */
export const AREA_RADIUS_KM = 1.2

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/**
 * Areas by coordinates (Sandeep, 13 Nov 2026: the API's levels stop at the
 * mukim, so neighbourhoods like KLCC or Bukit Bintang come from the map). A
 * site within AREA_RADIUS_KM of a named area joins the nearest one; every
 * other site keeps the area its address gives. No site is ever dropped.
 */
export function assignAreas(sites: PublicSite[], anchors: AreaAnchor[], radiusKm = AREA_RADIUS_KM): PublicSite[] {
  if (!anchors.length) return sites
  return sites.map(s => {
    if (s.lat == null || s.lng == null) return s
    let best: AreaAnchor | null = null, bestKm = radiusKm
    for (const a of anchors) {
      const km = distanceKm({ lat: s.lat, lng: s.lng }, a)
      if (km <= bestKm) { best = a; bestKm = km }
    }
    // A raw district a guide area already names ("Chatuchak" beside "Chatuchak and Mo Chit",
    // "South Jakarta" beside "Kemang and South Jakarta") joins that area when it is near, so one
    // place never has two pages (Dinesh, 8 Dec 2026).
    if (!best && s.areaName) {
      const own = areaWords(s.areaName)
      let named = NAMED_AREA_KM
      for (const a of anchors) {
        const km = distanceKm({ lat: s.lat, lng: s.lng }, a)
        if (km <= named && own.length && own.every(w => areaWords(a.name).includes(w))) { best = a; named = km }
      }
    }
    return best ? { ...s, areaName: best.name, areaSlug: slugify(best.name) } : s
  })
}

/** How far a district named inside a guide area may sit from that area's point and still join it. */
export const NAMED_AREA_KM = 8
const areaWords = (name: string) => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w && !['and', 'the', 'of'].includes(w))

/**
 * A site's link is /locations/{country}/{city}/{site} (Rif, 7 Dec 2026): no area, because half
 * the sites have none of their own and areas move between pulls. Two sites can still share a
 * slug in one city (same short name, same reference ending), and a slug must never be an area's.
 * The one with the lower id keeps the plain slug; the other gets its own id ending, so both stay
 * reachable and neither link moves between runs.
 */
export function uniqueSlugs(sites: PublicSite[]): PublicSite[] {
  const seen = new Set<string>(sites.map(s => `${s.citySlug}/${s.areaSlug}`))
  return [...sites].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).map(s => fitLink(s)).map(s => {
    const key = `${s.citySlug}/${s.slug}`
    if (!seen.has(key)) { seen.add(key); return s }
    const slug = fitLink({ ...s, slug: `${s.slug}-${slugify(s.id).replace(/-/g, '').slice(-6)}` }, 2).slug
    seen.add(`${s.citySlug}/${slug}`)
    return { ...s, slug }
  }).map(withTitle)
}

/** Whole site links stay at 70 characters or less (spec 4.18): the name part gives way, word by word, never the code. */
export const SITE_LINK_MAX = 70
function fitLink(s: PublicSite, ends = 1): PublicSite {
  const prefix = `/locations/${s.countrySlug}/${s.citySlug}/`.length
  if (prefix + s.slug.length <= SITE_LINK_MAX) return s
  // ends: the code, plus the id ending uniqueSlugs adds when two sites share a slug.
  const words = s.slug.split('-'), code = words.splice(-ends).join('-')
  while (words.length > 1 && prefix + words.join('-').length + code.length + 1 > SITE_LINK_MAX) words.pop()
  // One long word left (a name that is a code, "bangphlee111106kiosk06bc…"): cut the word itself.
  const room = SITE_LINK_MAX - prefix - code.length - 1
  if (words.length === 1 && words[0].length > room && room >= 8) words[0] = words[0].slice(0, room)
  return { ...s, slug: `${words.join('-')}-${code}` }
}

/**
 * Every site page gets its own title (Rif, 7 Dec 2026: no repeated content). Sites that share a name
 * and place ("Pedestrian Bridge Billboard, Negeri Sembilan") get their site number added, which is
 * the end of their link, so the title stays the same between pulls.
 */
function withTitle(s: PublicSite, _i: number, all: PublicSite[]): PublicSite {
  const plain = siteTitle({ ...s, title: undefined })
  const clash = (titleCounts.get(all) ?? countTitles(all)).get(plain)! > 1
  // The heading: the same short name the title starts with, a little longer (Rif, 8 Dec 2026).
  return { ...s, title: clash ? siteTitle(s, `#${s.slug.split('-').pop()!.toUpperCase()}`) : plain, heading: shortName(s.name, 48) }
}
const titleCounts = new WeakMap<PublicSite[], Map<string, number>>()
function countTitles(all: PublicSite[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const s of all) { const t = siteTitle({ ...s, title: undefined }); m.set(t, (m.get(t) ?? 0) + 1) }
  titleCounts.set(all, m)
  return m
}

/** An area earns its own buyer page at this many sites (owner, 26 Oct 2026). */
export const AREA_MIN_SITES = 3

export type AreaPage = { kind: 'buyer' | 'supply'; name: string; slug: string; sites: PublicSite[] }

/**
 * Which areas get a page. Buyer page: 3+ sites. Supply-wanted page: a famous
 * area with fewer — it asks media owners to list their screens with us, and
 * still points buyers at what we have nearby.
 */
export function areaPages(sites: PublicSite[], famous: string[]): AreaPage[] {
  const by = new Map<string, AreaPage>()
  for (const s of sites) {
    const a = by.get(s.areaSlug) ?? { kind: 'buyer' as const, name: s.areaName, slug: s.areaSlug, sites: [] }
    a.sites.push(s)
    by.set(s.areaSlug, a)
  }
  const out: AreaPage[] = []
  for (const a of by.values()) if (a.sites.length >= AREA_MIN_SITES) out.push(a)
  for (const name of famous) {
    const slug = slugify(name)
    if (out.some(a => a.slug === slug)) continue
    out.push({ kind: 'supply', name, slug, sites: by.get(slug)?.sites ?? [] })
  }
  return out.sort((x, y) => (x.kind === y.kind ? y.sites.length - x.sites.length : x.kind === 'buyer' ? -1 : 1))
}

/**
 * What a site list sends to the browser: enough for the card, the filters,
 * search and the map pin. Specs, extra photos and the description stay on the
 * server and arrive when someone opens Details (/api/inventory/site). Empty
 * fields are left out entirely. Kuala Lumpur with API data has ~2,000 sites,
 * and every byte here is repeated that many times in the page.
 */
export function toSiteCard(s: PublicSite): PublicSite {
  const card: Partial<PublicSite> = { ...s, photos: s.photos.slice(0, 1), specs: null, description: null, oldSlug: undefined, title: undefined, heading: undefined }
  for (const k of Object.keys(card) as (keyof PublicSite)[]) {
    const v = card[k]
    if (v == null || v === false) delete card[k]
  }
  return card as PublicSite
}

/** A site earns its own page only with a photo; without one it is listed, not paged. */
/** A site earns its own page only with a photo and a trustworthy map pin (no-pin sites are listed, not paged). */
export const siteHasPage = (s: PublicSite) => s.photos.length > 0 && s.lat != null

export const formatCount = (n: number) => n.toLocaleString('en-US')

// ── Cities by map point, for every country without a place plan (Rif, 8 Dec 2026) ─────────────
// Malaysia's cities come from its approved place plan (src/data/place-names.ts). Every other
// country is grouped by one rule, so a new country needs no list: the address levels give the
// names, the map points decide which names are cities. Checked on Thailand, Indonesia, the
// Philippines, Singapore and Vietnam (8 Dec 2026), whose address levels all mean different things.
//   1. A region whose sites sit within CITY_KM of their middle (most of them) is one city
//      (Bangkok, Jakarta, Metro Manila); a wider region (West Java) splits into its level-2 places.
//      A country that small (Singapore) is one city.
//   2. Two spellings of one place (Bangkok / Bangkok Metropolis, Jakarta / Jakarta Raya, "Kota
//      Bandung" / Bandung) are one city: the smaller joins the bigger when its middle lies inside it,
//      or when their names match without generic words (kota, province, metropolis, raya).
//   3. A place with fewer than MIN_CITY_SITES sites, or a site with no place name, joins the
//      nearest city within JOIN_KM; otherwise it keeps its own page. No site is ever dropped, except one
//      withCityDistricts could only name by its state, when no city is near or in its address (28 Dec 2026).
//   4. Inside a city the area is the next address level down (districts), else the city.
export const CITY_KM = 25
export const JOIN_KM = 30
export const MIN_CITY_SITES = 5
const GENERIC = new Set(['kota', 'kabupaten', 'regency', 'province', 'provinsi', 'changwat', 'metropolis', 'metropolitan', 'raya', 'special', 'capital', 'region', 'daerah', 'khusus', 'ibukota', 'dki', 'of', 'the'])
/** A place's name without generic words or spaces: "Chon Buri" and "Chonburi", "Kota Bandung" and "Bandung" match. */
const placeKey = (n: string, dropCity = false) => {
  const words = slugify(n).split('-').filter(w => w && !GENERIC.has(w) && !(dropCity && w === 'city'))
  return words.join('') || slugify(n).replace(/-/g, '')
}
/** "GEYLANG" → "Geylang"; mixed case is kept as the API wrote it. */
const tidyPlace = (n: string) => {
  const s = n.replace(/\s+/g, ' ').trim().replace(/\s+Province$/i, '')
  return s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/(^|[\s\-/(])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase()) : s
}
type Pt = { lat: number; lng: number }
const middle = (pts: Pt[]): Pt => ({ lat: pts.reduce((a, p) => a + p.lat, 0) / pts.length, lng: pts.reduce((a, p) => a + p.lng, 0) / pts.length })
/** How far from the middle 80% of the points are: a place's size, ignoring a few stray pins. */
const reach = (pts: Pt[], c: Pt, share = 0.8) => {
  const d = pts.map(p => distanceKm(p, c)).sort((a, b) => a - b)
  return d.length ? d[Math.floor(share * (d.length - 1))] : 0
}
/**
 * An address level for mapCities. Where the map point named only the region (Singapore's points
 * stop at "Central"), the stored lower levels are kept when the stored region is the same one.
 */
const levelOf = (r: InventoryRecord, n: number) => {
  const own = level(r, n)
  if (own || n < 2) return own
  const st = (r as { stored?: Record<string, string | null> }).stored
  const same = st?.adminLevel1Name && level(r, 1) && placeKey(st.adminLevel1Name) === placeKey(level(r, 1)!)
  return same ? st?.[`adminLevel${n}Name`]?.trim() || null : null
}

/**
 * The place levels OpenStreetMap gives for a site's map point (Dinesh, 8 Dec 2026: the API's levels
 * put Singapore's regions beside its areas, BGC in Makati, Bekasi and Depok in Jakarta). Level 1 is
 * the state or region; where there is none (Bangkok, Jakarta, Singapore are their own), the city
 * itself, and its districts become level 2. Names that are not in Latin letters are skipped.
 * Null when there are no parts: the API's levels stay.
 */
export function mapLevels(parts: Record<string, string> | null | undefined, regionIsCity = false): [string | null, string | null, string | null] | null {
  if (!parts) return null
  const tidy = (v?: string) => {
    if (!v || /[^\u0000-\u024f\u1e00-\u1eff\s\-–'’.,()]/.test(v)) return null
    const t = v.replace(/^(?:special capital region of|daerah khusus ibukota|city of|kota|kabupaten|mueang|kecamatan|kelurahan|desa)\s+/i, '')
      .replace(/\s+(?:city municipality|town municipality|subdistrict municipality|municipality|subdistrict|district|province|regency|region)$/i, '').trim()
    // Not a place name: "District I", "Delineation of Pateros' Boundary Claim".
    // "Desa Pamijen Kecamatan Sokaraja" is a village and its district in one: not a place name.
    return t && !/^district\s+[ivx\d]+$|boundary|delineation|bkecamatanb/i.test(t) ? t : null
  }
  const first = (...ks: string[]) => ks.map(k => tidy(parts[k])).find(Boolean) ?? null
  // A Thai "Subdistrict Municipality" is a council inside a district, not the city people search
  // for: Chiang Mai's sites sit in "Nong Pa Khrang", whose district is Mueang Chiang Mai.
  // An Indonesian "Kecamatan" (district), "Kelurahan" or "Desa" (village) is not a city either.
  // regionIsCity: where OpenStreetMap's "region" sits below the state (Indonesia's kota and kabupaten:
  // "Palu" in Central Sulawesi), it is the city when the point names none; never where it sits above
  // (the Philippines' "Western Visayas"). The caller decides from the whole country (regionBelowState).
  const notCity = (v?: string) => /subdistrict|tambon|^\s*(?:kecamatan|kelurahan|desa)\s/i.test(v ?? '')
  const cityKeys = ['city', 'municipality', 'county', 'town', ...(regionIsCity && parts.state && parts.region !== parts.state ? ['region'] : []), 'village']
  const city = cityKeys.filter(k => !notCity(parts[k])).map(k => tidy(parts[k])).find(Boolean) ?? null
  const district = first('suburb', 'quarter', 'city_district') ?? (/^\s*kecamatan\s/i.test(parts.municipality ?? '') ? tidy(parts.municipality) : null)
  const state = first('state', 'province', 'region')
  if (state) return [state, city, district ?? first('village', 'neighbourhood')]
  // No state: the city is level 1 ("North Jakarta" → Jakarta), its districts level 2.
  const stem = city?.replace(/^(?:north|south|east|west|central)\s+|\s+(?:utara|selatan|timur|barat|pusat)$/gi, '').trim() || null
  return stem ? [stem, district ?? (stem !== city ? city : null), first('quarter', 'neighbourhood')] : null
}

/** The record with OpenStreetMap's levels in place of the API's, when it has them. */
export function withMapLevels(r: InventoryRecord, regionIsCity = false): InventoryRecord {
  const m = mapLevels(r.mapParts, regionIsCity)
  if (!m?.[0]) return r
  // mapRegion: level 1 is a state or region, not a city (mapCities may name a compact one after its city).
  // A province (Thailand's) is itself the name people search for: never renamed.
  const mapRegion = !r.mapParts?.province && ['state', 'region'].some(k => r.mapParts?.[k])
  return { ...r, adminLevel1Name: m[0], adminLevel2Name: m[1], adminLevel3Name: m[2], stored: undefined, mapRegion } as InventoryRecord
}

/** Whether OpenStreetMap's "region" sits below the state in this country (Indonesia: a kota or
 *  kabupaten) rather than above it (the Philippines: one region holds several provinces). */
export function regionBelowState(parts: (Record<string, string> | null | undefined)[]): boolean {
  const states = new Map<string, Set<string>>()
  for (const p of parts) if (p?.region && p.state && p.region !== p.state) states.set(p.region, (states.get(p.region) ?? new Set()).add(p.state))
  return states.size > 0 && [...states.values()].every(s => s.size === 1)
}

/** Names that are a state or region in this country (OpenStreetMap's, and the API's level 1), as
 *  place keys: an area with one of these names beside real areas is a wrong address level. */
export function regionNameKeys(records: InventoryRecord[]): Set<string> {
  const key = (s: string) => slugify(s).replace(/-/g, '')
  return new Set(records.flatMap(r => [r.mapParts?.state, r.mapParts?.region, r.adminLevel1Name]).filter((n): n is string => !!n).map(n => key(n.replace(/\s+region$/i, ''))))
}

/**
 * Names a site's city from its district, for a country in CITY_DISTRICTS (src/data/place-names.ts): the
 * city becomes level 1, so mapCities groups by city instead of by state. Countries not listed are untouched.
 */
export function withCityDistricts(r: InventoryRecord, at: { lat: number | null; lng: number | null }, plan: CityDistricts | undefined): InventoryRecord {
  if (!plan) return r
  const state = levelOf(r, 1)
  if (!state || plan.wholeStates.includes(state)) return r
  const district = levelOf(r, 2)
  const p = at.lat != null && at.lng != null ? { lat: at.lat, lng: at.lng } : null
  // With no district, the state's own name may stand in ("Karnataka" near Bengaluru).
  // Accents don't count: production writes "Bijāpur" for some Vijayapura sites (Rif, 29 Dec 2026).
  const bare = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const want = bare(district ?? state)
  const own = plan.cities.find(c => c.districts.some(d => bare(d) === want) && (!p || distanceKm(p, c) <= (c.km ?? 35)))
  const city = own?.name ?? district
  // No area from the address levels below the district: production's named Noida's areas "Bindki" and "Etmadpur",
  // towns 100s of km away (28 Dec 2026). Areas come from the city guide's places (assignAreas); staging's lists
  // were the same without them.
  if (city) return { ...r, adminLevel1Name: city, adminLevel2Name: null, adminLevel3Name: null, stored: undefined, mapRegion: false } as InventoryRecord
  // A state is never a city (Rif, 28 Dec 2026: production made "Maharashtra" of 81 Mumbai sites whose point
  // lookup came back without a district). mapCities places such a site with the nearest city or the one its
  // address names, or holds it back. Never by its lower address levels ("Bindki" on 590 Noida sites) and never
  // by this list alone (Delhi is not on it: West Delhi's sites went to Gurugram). Both seen on production, 28 Dec.
  return { ...r, adminLevel1Name: null, adminLevel2Name: null, adminLevel3Name: null, stored: undefined, mapRegion: false, noCity: true } as InventoryRecord
}

export function mapCities(sites: { r: InventoryRecord; s: PublicSite }[], names: Record<string, string> = {}, cityNames: string[] = []): PublicSite[] {
  if (!sites.length) return []
  const keepApart = new Set(cityNames.map(n => placeKey(n)))
  const nameOf = (n: string | null) => (n ? tidyPlace(names[n.trim()] ?? n) : null)
  const ptOf = (s: PublicSite): Pt | null => (s.lat != null && s.lng != null ? { lat: s.lat, lng: s.lng } : null)
  const all = sites.map(x => ptOf(x.s)).filter((p): p is Pt => !!p)
  const country = sites[0].s.countryName

  // A city-sized country (nearly every site within CITY_KM) is one city; its areas are its places.
  if (all.length && reach(all, middle(all), 0.98) <= CITY_KM) {
    return tidyAreas(sites.map(({ r, s }) => withPlace(s, country, nameOf(levelOf(r, 2)) ?? nameOf(levelOf(r, 1)) ?? country)))
  }

  type Group = { key: string; name: string; members: { r: InventoryRecord; s: PublicSite; area: string | null }[]; c: Pt | null; r80: number }
  const build = (key: string, name: string, members: Group['members']): Group => {
    const pts = members.map(m => ptOf(m.s)).filter((p): p is Pt => !!p)
    const c = pts.length ? middle(pts) : null
    return { key, name, members, c, r80: c ? reach(pts, c) : 0 }
  }
  const bucket = <T,>(xs: T[], k: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of xs) m.set(k(x), [...(m.get(k(x)) ?? []), x]); return m }

  // 1. Regions, then wide regions split into their level-2 places.
  let groups: Group[] = []
  const loose: Group['members'] = []
  for (const [key, list] of bucket(sites, x => placeKey(nameOf(levelOf(x.r, 1)) ?? ''))) {
    const region = nameOf(levelOf(list[0].r, 1))
    if (!key || !region) { loose.push(...list.map(x => ({ ...x, area: nameOf(levelOf(x.r, 2)) }))); continue }
    const g = build(key, region, list.map(x => ({ ...x, area: nameOf(levelOf(x.r, 2)) ?? nameOf(levelOf(x.r, 3)) })))
    if (g.r80 <= CITY_KM) {
      // A compact region whose sites are mostly in one city is that city ("Central Visayas" → Cebu City;
      // Dinesh, 8 Dec 2026). Only a real region: Bangkok and Jakarta are cities with no state above them.
      // A region named after its city ("Special Region of Yogyakarta") is that city, even where a
      // neighbouring regency (Sleman) has more of its sites (Dinesh's check, 8 Dec 2026).
      const areas = list.some(x => (x.r as { mapRegion?: boolean }).mapRegion) ? [...bucket(g.members.filter(m => m.area), m => m.area!).entries()] : []
      // Of its spellings, the one most sites use ("Bắc Ninh City", not "Bac Ninh City").
      const own = areas.filter(([a]) => placeKey(a, true) === placeKey(region, true)).sort((a, b) => b[1].length - a[1].length)[0]
      const top = own ?? areas.sort((a, b) => b[1].length - a[1].length)[0]
      // The region's own name stays when it is already a city's ("Bắc Ninh City"); "Special Region of
      // Yogyakarta" becomes "Yogyakarta".
      const plain = slugify(region).split('-').every(w => !GENERIC.has(w))
      groups.push(own && plain && placeKey(own[0]) === placeKey(region) ? g : top && (own || top[1].length * 2 >= list.length) ? build(placeKey(top[0]), top[0], g.members) : g)
      continue
    }
    for (const [k2, sub] of bucket(list, x => placeKey(nameOf(levelOf(x.r, 2)) ?? ''))) {
      const place = nameOf(levelOf(sub[0].r, 2))
      const members = sub.map(x => ({ ...x, area: nameOf(levelOf(x.r, 3)) }))
      if (!k2 || !place) loose.push(...members)
      else groups.push(build(k2, place, members))
    }
  }

  // 2. One place, two spellings. Biggest first, so the smaller always joins the bigger.
  const merge = () => {
    groups.sort((a, b) => b.members.length - a.members.length)
    const out: Group[] = []
    for (const g of groups) {
      // Two cities a country lists as cities people search for (CITY_DISTRICTS) are never one place by distance
      // (Rif, 28 Dec 2026: production's wider Noida took Ghaziabad, 10.7 km away). Wrongly named groups still
      // join by distance (production's "Paschim Medinipur" sites in Salt Lake belong to Kolkata).
      const apart = (b: Group) => keepApart.has(placeKey(b.name)) && keepApart.has(placeKey(g.name))
      const into = out.find(b => b.key === g.key || (b.c && g.c && b.r80 <= CITY_KM && g.r80 <= CITY_KM && distanceKm(g.c, b.c) <= Math.max(b.r80, 3) && !apart(b)))
      if (into) {
        // The merged city keeps the bigger one's name, unless the smaller one's name is where its
        // sites say they are: Vietnam files Ho Chi Minh City under "Southeast" (Rif, 8 Dec 2026).
        const members = [...into.members, ...g.members]
        const says = (n: string) => members.filter(m => m.area && placeKey(m.area, true) === placeKey(n, true)).length
        const name = says(g.name) > Math.max(says(into.name), members.length / 10) ? g.name : into.name
        out[out.indexOf(into)] = build(into.key, name, members)
      }
      else out.push(g)
    }
    groups = out
  }
  merge()
  // A site filed under a region whose own place is another city ("Jawa Barat" / "Kota Bandung")
  // belongs to that city.
  const byKey = new Map(groups.map(g => [g.key, g]))
  for (const g of [...groups]) {
    const stay: Group['members'] = []
    for (const m of g.members) {
      // "Ho Chi Minh City" filed under "Southeast" joins "Hồ Chí Minh": names match without "City",
      // and only when the site is within JOIN_KM of that city (Quezon City is not Quezon province).
      const other = m.area ? byKey.get(placeKey(m.area)) ?? byKey.get(placeKey(m.area, true)) : undefined
      const p = ptOf(m.s)
      const near = !p || !other?.c || distanceKm(p, other.c) <= JOIN_KM
      if (other && other !== g && near && other.members.length >= MIN_CITY_SITES) other.members.push({ ...m, area: nameOf(levelOf(m.r, 3)) })
      else stay.push(m)
    }
    g.members = stay
  }
  groups = groups.filter(g => g.members.length).map(g => build(g.key, g.name, g.members))
  merge()

  // 3. Small places and nameless sites join the nearest city within JOIN_KM.
  const cities = groups.filter(g => g.members.length >= MIN_CITY_SITES && g.c)
  const nearest = (p: Pt | null) => {
    if (!p) return null
    let best: Group | null = null, km = JOIN_KM
    for (const c of cities) { const d = distanceKm(p, c.c!); if (d <= km) { best = c; km = d } }
    return best
  }
  const placed: PublicSite[] = []
  const put = (city: string, m: Group['members'][number], area: string | null) => placed.push(withPlace(m.s, city, area ?? city))
  // Small places with no city near them keep their own page, but two of them within 5 km are one
  // (the consistency check's rule): Sokaraja's one site goes with Purwokerto's.
  const lone: Group[] = []
  for (const g of groups) {
    const own = g.members.length >= MIN_CITY_SITES || !g.c
    const twin = own || nearest(g.c) ? null : lone.find(l => distanceKm(l.c!, g.c!) <= 5)
    if (!own && !nearest(g.c) && !twin) lone.push(g)
    for (const m of g.members) {
      if (twin) { put(twin.name, m, m.area ?? g.name); continue }
      const to = own ? null : nearest(ptOf(m.s))
      // A small place that joins a city stays named as its area ("Vadhana" inside Bangkok).
      if (to) put(to.name, m, m.area ?? g.name)
      else put(g.name, m, m.area)
    }
  }
  for (const m of loose) {
    const to = nearest(ptOf(m.s))
    // A site withCityDistricts found no city for (only its state): the nearest city, else the nearest smaller
    // place, else a city its address names (within 100 km of its point), else held back. A state is never a city
    // (Rif, 28 Dec 2026).
    if ((m.r as { noCity?: boolean }).noCity) {
      const p = ptOf(m.s), a = ` ${slugify(m.s.address ?? '').replace(/-/g, ' ')} `
      const anyNear = p ? groups.filter(g => g.c && distanceKm(p, g.c) <= JOIN_KM).sort((x, y) => distanceKm(p, x.c!) - distanceKm(p, y.c!))[0] : undefined
      const said = to ?? anyNear ?? cities.filter(c => a.includes(` ${slugify(c.name).replace(/-/g, ' ')} `) && (!p || distanceKm(p, c.c!) <= 100))
        .sort((x, y) => y.members.length - x.members.length)[0]
      if (said) put(said.name, m, m.area)
      continue
    }
    put(to?.name ?? nameOf(levelOf(m.r, 1)) ?? m.s.cityName, m, m.area)
  }
  return tidyAreas(placed)
}

function withPlace(s: PublicSite, city: string, area: string): PublicSite {
  return { ...s, cityName: city, citySlug: slugify(city), areaName: area, areaSlug: slugify(area) }
}

/** Inside one city, "Makati" and "Makati City" are one area: the spelling with more sites wins. An area never takes its city's link. */
function tidyAreas(sites: PublicSite[]): PublicSite[] {
  const count = new Map<string, Map<string, number>>()
  for (const s of sites) {
    const k = `${s.citySlug}|${placeKey(s.areaName, true)}`
    const m = count.get(k) ?? new Map<string, number>()
    m.set(s.areaName, (m.get(s.areaName) ?? 0) + 1); count.set(k, m)
  }
  return sites.map(s => {
    const best = [...count.get(`${s.citySlug}|${placeKey(s.areaName, true)}`)!].sort((a, b) => b[1] - a[1])[0][0]
    return placeKey(best, true) === placeKey(s.cityName, true) ? withPlace(s, s.cityName, s.cityName) : withPlace(s, s.cityName, best)
  })
}
