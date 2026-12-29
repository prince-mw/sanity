// Checks for the inventory rules. No test runner in this repo, so run directly:
//   npx -y tsx src/lib/inventory/normalize.check.ts
import { SAMPLE_RECORDS, SAMPLE_LEVELS, FAMOUS_AREAS } from '../../data/inventory-sample'
import { PLACE_PLANS, PLACE_NAMES, CITY_DISTRICTS } from '../../data/place-names'
import { isPublishable, isTestRecord, trustedLevels, placementOf, needsPhoto, plausibleSize, toPublicSite, toSiteCard, areaPages, siteHasPage, parsePoint, assignAreas, distanceKm, AREA_MIN_SITES, weakAddress, mapCities, mapLevels, withMapLevels, withCityDistricts, regionBelowState, shortName, siteTitle, displayName } from './normalize'
import type { InventoryRecord, PublicSite } from './types'
import { withPinState, pointKey } from './pinStates'
import pinStatesFile from '../../data/pin-states-malaysia.json'
import addressVerdictsFile from '../../data/address-check-malaysia.json'
import { withPinAddress } from './addressCheck'

let bad = 0
const check = (ok: boolean, m: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) bad++ }

const sites = SAMPLE_RECORDS.filter(isPublishable).map(r => toPublicSite(r, SAMPLE_LEVELS.malaysia)).filter(Boolean) as PublicSite[]
const json = JSON.stringify(sites)

check(!sites.some(s => s.name === 'Private test site'), 'a private site never becomes a public site')
check(!/mediaOwner|Hidden on the website/.test(json), 'no media owner reaches a public site')
check(!/"prices"|daily|monthly|cpm|MYR/.test(json), 'no price reaches a public site')
check(new Set(sites.map(s => s.slug)).size === sites.length, 'every site slug is unique')
check(sites.every(s => /^[a-z0-9-]+$/.test(s.slug)), 'slugs are clean URL text')
check(toPublicSite(SAMPLE_RECORDS[0], SAMPLE_LEVELS.malaysia)!.slug === toPublicSite(SAMPLE_RECORDS[0], SAMPLE_LEVELS.malaysia)!.slug, 'a slug is stable between runs')

const areas = areaPages(sites, FAMOUS_AREAS['malaysia/kuala-lumpur'])
const bb = areas.find(a => a.slug === 'bukit-bintang')
check(bb?.kind === 'buyer' && bb.sites.length >= AREA_MIN_SITES, 'an area with 3+ sites gets a buyer page')
check(areas.find(a => a.slug === 'trx')?.kind === 'supply', 'a famous area under 3 sites gets a media-owners-wanted page')
check(areas.find(a => a.slug === 'bangsar')?.kind === 'supply', 'a famous area with no sites still gets a page')
check(!areas.some(a => a.slug === 'dutamas'), 'a non-famous area under 3 sites gets no page (its sites stay on the city page)')
check(!siteHasPage(sites.find(s => s.name === 'Lot 10 Junction Lightbox')!), 'a site with no photo gets no page of its own')
check(siteHasPage(sites.find(s => s.name === 'Menara Tan & Tan')!), 'a site with a photo gets a page')
check(JSON.stringify(parsePoint('POINT(101.71 3.14)')) === '{"lat":3.14,"lng":101.71}', 'map points read longitude first, as the API sends them')

// The address decides the place, and no site is dropped over a missing level (Rif, 11 Nov 2026).
const base = SAMPLE_RECORDS.find(r => isPublishable(r))!
const noArea = toPublicSite({ ...base, id: 'x-no-area', adminLevel3Name: null, adminLevel4Name: null }, { city: 2, area: 3 })
check(!!noArea && noArea.areaName === noArea.cityName, 'a site with no area is kept, listed under its city')
const noCity = toPublicSite({ ...base, id: 'x-no-city', adminLevel2Name: null }, { city: 2, area: 3 })
check(!!noCity && noCity.cityName === base.adminLevel1Name?.trim(), 'a site with no city level falls back to the level above')

// The live API's own shapes (staging pull, 13 Nov 2026).
const api = { ...base, id: 'api-1', referenceId: 'MYS-LAN-D-00000-10491', specs: null, size: null, venueTaxonomyName: null,
  medias: [{ mediaType: 'asset', url: 'https://cdn.example/a.jpg' }, { mediaType: 'thumbnail', url: 'https://cdn.example/t.jpg' }, { mediaType: 'asset', url: 'https://cdn.example/v.mp4' }],
  thumbnailUrl: 'https://cdn.example/tn_t.jpg', thumbnailUrlOriginal: 'https://cdn.example/t.jpg',
  venues: [{ name: 'Retail' }, { name: 'Mall' }], panels: [{ pixelWidth: 1080, pixelHeight: 1920, physicalWidth: 2.27, physicalHeight: 3.97, screenCount: 1 }],
  requiresContentApproval: true }
const a = toPublicSite(api, { city: 2, area: 3 })!
check(a.photos[0] === 'https://cdn.example/t.jpg' && a.photos.includes('https://cdn.example/a.jpg'), 'API photos marked "asset"/"thumbnail" are kept, the chosen one first')
check(!a.photos.some(u => u.endsWith('.mp4') || u.includes('tn_')), 'videos and the small tn_ copy are not used as photos')
check(a.venueType === 'Mall' && a.size === '2.27m × 3.97m', 'venue and size come from the API venues and panels')
check(a.specs?.resolution === '1080 px × 1920 px' && a.specs?.contentApproval === true, 'screen resolution comes from the API panels')
check(!isPublishable({ ...api, archived: true }), 'an archived site never shows')
check(!isPublishable({ ...api, publication: 'specific' }), 'a site shown to chosen agencies only never shows publicly')
check(!isPublishable({ ...api, name: 'TEST - Jln Bukit Bintang' }) && !isPublishable({ ...api, name: 'DisplayInventory1016b34' }), 'test placeholders never show')
check(isPublishable({ ...api, name: 'Testing Grounds Mall' }), 'a real name that starts with "Test…" still shows')
for (const n of ['Kelantan Rive1d562', 'QA THIS IS MY DATA 23', 'Import Digital 2026-09-30T11-18-02 #1', 'FLEET CLASSIC CHECK', 'Classic Check 7508', 'test123', 'Testing fits qa 0217', 'digital invnetory 19/08', 'single board', 'vic-qa']) check(!isPublishable({ ...api, name: n }), `test record "${n}" never shows`)
for (const n of ['Menara Tan & Tan', 'JIM Melaka 2', 'LOW8 - Plaza Low Yat (8)', 'Jalan Bukit Bintang-1', 'DC4 - Damansara City Mall (4)']) check(isPublishable({ ...api, name: n }), `real name "${n}" still shows`)

// Areas by coordinates: the nearest named area within the radius, else the address's own area.
const near = (lat: number, lng: number, id: string) => ({ ...a, id, lat, lng, areaName: 'Bandar Kuala Lumpur', areaSlug: 'bandar-kuala-lumpur' })
const anchors = [{ name: 'KLCC', lat: 3.1579, lng: 101.7116 }, { name: 'Bukit Bintang', lat: 3.1466, lng: 101.7113 }]
const placed = assignAreas([near(3.1585, 101.7120, 'k'), near(3.1470, 101.7110, 'b'), near(3.0, 101.5, 'far')], anchors)
check(placed[0].areaSlug === 'klcc' && placed[1].areaSlug === 'bukit-bintang', 'a site near a named area joins the nearest one')
check(placed[2].areaSlug === 'bandar-kuala-lumpur' && placed.length === 3, 'a site near no named area keeps its address area and is never dropped')
check(Math.abs(distanceKm(anchors[0], anchors[1]) - 1.26) < 0.05, 'distances are in kilometres')

// Site lists send a slim card; Details fetches the rest (13 Nov 2026: KL page weight).
const card = toSiteCard(a)
check(card.photos.length === 1 && !('specs' in card) && !('description' in card), 'a list card carries one photo and no specs or description')
check(!Object.values(card).some(v => v == null), 'a list card leaves empty fields out')
check(card.id === a.id && card.slug === a.slug && card.lat === a.lat && card.areaSlug === a.areaSlug, 'a list card keeps what the card, filters and map need')

// Place by the map point (hygiene scan, 14 Nov 2026). Rif's two examples, as the API holds them.
const MY = { states: { Pahang: ['pahang'], Kedah: ['kedah'], 'Kuala Lumpur': ['kuala lumpur'], Selangor: ['selangor'] }, postcodes: [[25, 28, 'Pahang'], [5, 9, 'Kedah'], [50, 60, 'Kuala Lumpur'], [40, 48, 'Selangor']] as [number, number, string][] }
const tl = { ...api, adminLevel0Name: 'Malaysia', adminLevel1Name: 'Kuala Lumpur', adminLevel2Name: 'Kuala Lumpur', adminLevel3Name: null, address: 'Jalan Tanjung Lumpur, 26060 Balok, Pahang, Malaysia', resolved: { adminLevel0Name: 'Malaysia', adminLevel1Name: 'Pahang', adminLevel2Name: 'Kuantan', adminLevel3Name: 'Kuala Kuantan' } }
const moved = trustedLevels(tl, MY)
check(moved.source === 'point' && moved.record.adminLevel1Name === 'Pahang' && moved.record.adminLevel2Name === 'Kuantan', 'a site whose point and address say Pahang is placed in Pahang, not its stored Kuala Lumpur')
const pin = trustedLevels({ ...tl, address: 'Jalan Ampang, 50450 Kuala Lumpur', resolved: { adminLevel0Name: 'Malaysia', adminLevel1Name: 'Kedah', adminLevel2Name: 'Kuala Muda' } }, MY)
check(pin.source === 'stored' && pin.record.adminLevel1Name === 'Kuala Lumpur', 'when the address confirms the stored state, a misplaced pin does not move the site')
check(trustedLevels({ ...tl, resolved: null }, MY).source === 'no-point', 'a site without a resolved point keeps its stored place')
check(trustedLevels({ ...tl, resolved: { adminLevel0Name: 'Singapore', adminLevel1Name: 'Singapore' } }, MY).source === 'stored', 'a point in another country never moves a site out of its country')
check(trustedLevels({ ...tl, address: null }, MY).source === 'point', 'with no address, the point wins')

// Sizes: never show an impossible one.
const indoorRec = { ...api, venues: [{ name: 'Office Buildings' }] }
check(!plausibleSize(indoorRec, 40, 60) && plausibleSize(indoorRec, 2.27, 3.97), 'an indoor screen of 40 m x 60 m is hidden; 2.27 m x 3.97 m shows')
check(!plausibleSize({ ...api, venues: [{ name: 'Outdoor' }], panels: [{ pixelWidth: 1920, pixelHeight: 1080 }] }, 1920, 1080), 'pixel counts typed into metres are hidden')
check(plausibleSize({ ...api, venues: [{ name: 'Outdoor' }] }, 30, 20), 'a 30 m x 20 m roadside billboard shows')

// The display bar: two of stored state, map point and address must agree (Rif, 14 Nov 2026).
const bar = (stored: string, point: string | null, addr: string | null, defaultPin = false) =>
  placementOf({ ...tl, adminLevel1Name: stored, address: addr, resolved: point ? { adminLevel0Name: 'Malaysia', adminLevel1Name: point } : null }, MY, defaultPin)
check(bar('Kuala Lumpur', 'Pahang', '26060 Balok, Pahang').display === 'show' && bar('Kuala Lumpur', 'Pahang', '26060 Balok, Pahang').record.adminLevel1Name === 'Pahang', 'point + address agree: shown, placed by the point')
check(bar('Selangor', 'Selangor', null).display === 'show', 'stored + point agree with no address: shown')
const np = bar('Kedah', 'Selangor', 'Sungai Petani, Kedah')
check(np.display === 'no-pin' && np.record.adminLevel1Name === 'Kedah' && !np.record.geoms?.length, 'stored + address agree, point elsewhere: shown under its stored state without a pin')
check(bar('Kedah', 'Kedah', 'Sungai Petani, Kedah', true).display === 'no-pin', 'a shared default pin is not trusted even when it agrees')
check(bar('Kedah', 'Negeri Sembilan', null).display === 'hold' && bar('Kedah', 'Negeri Sembilan', null).reason === 'no-tiebreak', 'stored and point disagree with no address: held')
check(bar('Kedah', null, null, true).reason === 'single-signal', 'default pin and no address: held')
check(bar('Kedah', 'Selangor', 'Balok, Pahang').reason === 'three-way', 'all three disagree: held')

// One state, two spellings (the API renamed Penang and Terengganu, Nov 2026).
const pen = placementOf({ ...api, adminLevel1Name: 'Penang', address: null, geoms: ['POINT(100.3 5.4)'], resolved: { adminLevel0Name: api.adminLevel0Name, adminLevel1Name: 'Pulau Pinang' } }, PLACE_PLANS.malaysia!.address!, false)
check(pen.display === 'show' && pen.record.adminLevel1Name === 'Pulau Pinang', 'Penang and Pulau Pinang are one state')
check(isTestRecord({ ...api, name: '50OSL - Screen B TEST' }), 'a name ending in TEST is a test record')
check(isTestRecord({ ...api, name: 'testing in production' }) && isTestRecord({ ...api, name: 'A13 Test Classic' }), 'the word test or testing anywhere is a test record')
check(isTestRecord({ ...api, name: 'Eric Dunn', referenceId: 'MYS-JUM-C-00000-11910' }) && isTestRecord({ ...api, name: 'Nova Billboard', referenceId: 'MYS-OUT-C-00000-15986' }), 'invented people and companies are test records, by reference')
check(!isTestRecord({ ...api, name: 'Spectacular Gantry', referenceId: 'MYS-LIB-C-00000-11942' }) && !isTestRecord({ ...api, name: 'Ampang Point', referenceId: 'MYS-ERA-D-00000-12271' }), 'real sites beside them are not')
check(!isTestRecord({ ...api, name: 'Jalan Protest Corner' }), 'a word containing test is not')

// Photos (Rif, 30 Nov 2026): no photo, not on the website, indoor or outdoor.
const bare = { ...api, medias: [], thumbnailUrl: null, thumbnailUrlOriginal: null }
check(needsPhoto({ ...bare, venueTaxonomyName: 'Outdoor > Billboards' }), 'an outdoor site without a photo is held')
check(needsPhoto({ ...bare, venueTaxonomyName: 'Retail > Malls' }), 'an indoor site without a photo is held')
check(needsPhoto({ ...bare, medias: [{ mediaType: 'video', url: 'https://x/a.mp4' }] }), 'a video alone is not a photo')
check(!needsPhoto({ ...bare, medias: [{ mediaType: 'asset', url: 'https://x/a.jpg' }] }), 'a site with a photo is shown')
check(!needsPhoto({ ...bare, thumbnailUrl: 'https://x/t.jpg' }), 'a thumbnail counts as a photo')

// Addresses (Rif, 14 Nov 2026: the full address has to be there): OpenStreetMap's for a trusted pin when the API has no street.
const at = (address: string | null, mapAddress: string | null, geoms = ['POINT(101.7000 3.1500)']) => toPublicSite({ ...api, address, mapAddress, geoms }, { city: 2, area: 3 })!
check(at('Lot 5, Jalan Ampang, 50450 Kuala Lumpur', 'Jalan X, KL').address === 'Lot 5, Jalan Ampang, 50450 Kuala Lumpur' && !at('Lot 5, Jalan Ampang, 50450 Kuala Lumpur', 'Jalan X, KL').addressFromMap, 'an API address with a street wins')
check(at('transit', 'Jalan Pudu, Bukit Bintang, 55100 Kuala Lumpur').address === 'Jalan Pudu, Bukit Bintang, 55100 Kuala Lumpur' && at('transit', 'Jalan Pudu, Bukit Bintang, 55100 Kuala Lumpur').addressFromMap === true, '"transit" gives way to the map address')
check(at('Kuantan, Pahang, Malaysia', 'Jalan Besar, 25000 Kuantan, Pahang').addressFromMap === true, 'a town-only address gives way to the map address')
check(at('transit', 'Jalan Pudu, KL', []).address === null, 'no trusted pin: no map address, and a one-word address is dropped')
check(at('Kuantan, Pahang, Malaysia', null).address === 'Kuantan, Pahang, Malaysia', 'no map address: the town-only address stays')
check(weakAddress('Malaysia') && weakAddress('55100, Kuala Lumpur, Malaysia') && !weakAddress('KM 6.8/FT26 KLIA HIGHWAY') && !weakAddress('SS7, 47301 Petaling Jaya, Selangor'), 'weak addresses: no street in them')

// Pins the API gave no state (pinStates.ts; Rif, 3 Dec 2026: Penang and Terengganu only).
const penPin: InventoryRecord = { ...api, adminLevel1Name: 'Penang', geoms: ['POINT(100.3 5.4)'], resolved: { adminLevel0Name: 'Malaysia', adminLevel1Name: null } }
const penKey = pointKey(penPin)!
check(withPinState('malaysia', penPin) === penPin, 'a pin missing from the file is left alone')
check(Object.keys(pinStatesFile).length > 0 && Object.values(pinStatesFile).every(v => ['Pulau Pinang', 'Trengganu'].includes(v.adminLevel1Name)), 'the pin file holds Penang and Terengganu only')
const [k0, v0] = Object.entries(pinStatesFile)[0]
const [lat, lng] = k0.split(',')
const known = { ...penPin, geoms: [`POINT(${lng} ${lat})`] }
check(withPinState('malaysia', known).resolved?.adminLevel1Name === v0.adminLevel1Name && withPinState('malaysia', known).resolved?.adminLevel2Name === v0.adminLevel2Name, 'a blank pin in the file gets its state, district and area')
check(withPinState('malaysia', { ...known, resolved: { adminLevel1Name: 'Kedah' } }).resolved?.adminLevel1Name === 'Kedah', "a pin the API placed keeps the API's state")
check(withPinState('singapore', known) === known && penKey.length > 0, 'other countries are left alone')

// Wrong addresses swapped for the pin's (addressCheck.ts), but not across the KL / Selangor border hold.
{
  const [id, v] = Object.entries(addressVerdictsFile).find(([, x]) => x.replace)!
  const [la, ln] = v.point.split(',')
  const base = { ...api, id, address: v.address, geoms: [`POINT(${ln} ${la})`] }
  check(withPinAddress('malaysia', { ...base, resolved: { adminLevel1Name: v.state } }).mapAddress === v.line, "a wrong address is swapped for the pin's when the API agrees on the state")
  check(withPinAddress('malaysia', { ...base, resolved: { adminLevel1Name: v.state === 'Kedah' ? 'Perlis' : 'Kedah' } }).address === v.address, 'it is kept when the API puts the pin in another state')
  check(withPinAddress('malaysia', { ...base, address: 'something else' }).address === 'something else', 'a changed address is left alone')
}

// Cities by map point for countries without a place plan (mapCities, 8 Dec 2026).
{
  const mk = (id: string, l1: string | null, l2: string | null, lat: number, lng: number) => {
    const r = { id, name: `Site ${id}`, adminLevel0Name: 'Testland', adminLevel1Name: l1, adminLevel2Name: l2 } as unknown as InventoryRecord
    const s = { id, countryName: 'Testland', cityName: l1 ?? '', citySlug: '', areaName: '', areaSlug: '', lat, lng } as unknown as PublicSite
    return { r, s }
  }
  const city = (lat: number, lng: number, l1: string | null, l2: string | null, n: number, p: string) =>
    Array.from({ length: n }, (_, i) => mk(`${p}${i}`, l1, l2, lat + (i % 5) * 0.01, lng + Math.floor(i / 5) * 0.01))
  const placed = mapCities([
    ...city(13.75, 100.5, 'Bangkok', 'Pathum Wan', 10, 'a'),
    ...city(13.76, 100.51, 'Bangkok Metropolis', 'Sathorn', 3, 'b'),
    ...city(-6.9, 107.6, 'West Java', 'Bandung', 8, 'c'),
    ...city(-6.6, 106.8, 'West Java', 'Bogor', 6, 'd'),
    ...city(-6.91, 107.61, 'Jawa Barat', 'Kota Bandung', 2, 'e'),
    ...city(13.8, 100.55, 'Bangkok', 'GEYLANG', 1, 'f'),
    ...city(13.74, 100.52, null, null, 1, 'g'),
  ])
  const at = (id: string) => placed.find(s => s.id === id)!
  check(placed.length === 31, 'mapCities never drops a site')
  check(at('a0').citySlug === 'bangkok' && at('b0').citySlug === 'bangkok', 'two spellings of one city in one place are one city')
  check(at('c0').citySlug === 'bandung' && at('d0').citySlug === 'bogor', 'a wide region splits into its own places')
  check(at('e0').citySlug === 'bandung', '"Kota Bandung" under another region name joins Bandung')
  check(at('g0').citySlug === 'bangkok', 'a site with no place name joins the nearest city')
  check(at('a0').areaName === 'Pathum Wan' && at('f0').areaName === 'Geylang', 'the area is the next level down, without ALL CAPS')
  const tiny = mapCities(city(1.3, 103.8, 'Central', 'Tampines', 6, 's').concat(city(1.35, 103.9, 'East', 'Bedok', 6, 't')))
  check(tiny.every(s => s.citySlug === 'testland'), 'a city-sized country is one city')
}

// India's clean-up before go-live (Rif, 28 Dec 2026; docs/specs/india-city-cleanup.md).
{
  const mk = (id: string, l1: string | null, l2: string | null, lat: number, lng: number, address: string | null = null) => {
    const r = { id, name: `Site ${id}`, adminLevel0Name: 'India', adminLevel1Name: l1, adminLevel2Name: l2 } as unknown as InventoryRecord
    const s = { id, countryName: 'India', cityName: l1 ?? '', citySlug: '', areaName: '', areaSlug: '', lat, lng, address } as unknown as PublicSite
    return { r: withCityDistricts(r, s, CITY_DISTRICTS.india), s }
  }
  const grid = (p: string, l1: string, l2: string | null, lat: number, lng: number, n: number, step = 0.004) =>
    Array.from({ length: n }, (_, i) => mk(`${p}${i}`, l1, l2, lat + (i % 6) * step, lng + Math.floor(i / 6) * step))
  const placed = mapCities([
    ...grid('mum', 'Maharashtra', 'Mumbai', 19.0, 72.84, 12),
    ...grid('mah', 'Maharashtra', null, 18.98, 72.84, 4),
    ...grid('war', 'Telangana', 'Warangal', 17.97, 79.59, 6),
    ...grid('tel', 'Telangana', null, 17.99, 79.6, 2),
    mk('adr', 'Telangana', null, 18.4, 79.6, 'Main Road, Hanamkonda, Warangal, Telangana 506001'),
    mk('and', 'Andaman and Nicobar Islands', null, 11.67, 92.73),
    // Noida spread wide, Ghaziabad compact beside it: its middle inside Noida's reach, its sites mostly not.
    ...grid('noi', 'Uttar Pradesh', 'Gautam Buddha Nagar', 28.47, 77.33, 36, 0.03),
    ...grid('ghz', 'Uttar Pradesh', 'Ghaziabad', 28.59, 77.4, 12, 0.012),
    ...grid('mys', 'Karnataka', 'Mysore', 12.3, 76.64, 6),
    ...grid('blg', 'Karnataka', 'Belgaum', 15.85, 74.51, 3),
    ...grid('bjp', 'Karnataka', 'Bijapur', 16.82, 75.71, 6),
    ...grid('cgb', 'Chhattisgarh', 'Bijapur', 18.8, 80.8, 6),
    // Production, 28 Dec: no district but a wrong lower level ("Bindki" on Noida sites); a Haryana site with no
    // district in West Delhi; a group with a wrong district name inside Kolkata.
    ...grid('del', 'Delhi', 'West', 28.63, 77.08, 12),
    ...grid('bnk', 'Uttar Pradesh', null, 28.5, 77.36, 3).map(x => ({ ...x, r: { ...x.r, adminLevel3Name: 'Bindki' } })),
    mk('hry', 'Haryana', null, 28.6, 77.06),
    ...grid('kol', 'West Bengal', 'Kolkata', 22.57, 88.36, 24, 0.01),
    ...grid('pmd', 'West Bengal', 'Paschim Medinipur', 22.6, 88.39, 6, 0.004),
    // Production names a Noida site's area "Bindki", stored and as level 3 when its map lookup failed.
    { ...mk('st3', 'Uttar Pradesh', 'Gautam Buddha Nagar', 28.531, 77.391), r: withCityDistricts({ id: 'st3', name: 'Site st3', adminLevel0Name: 'India', adminLevel1Name: 'Uttar Pradesh', adminLevel2Name: 'Gautam Buddha Nagar', adminLevel3Name: 'Bindki' } as unknown as InventoryRecord, { lat: 28.531, lng: 77.391 }, CITY_DISTRICTS.india) },
    { ...mk('stb', 'Uttar Pradesh', 'Gautam Buddha Nagar', 28.53, 77.39), r: withCityDistricts({ id: 'stb', name: 'Site stb', adminLevel0Name: 'India', adminLevel1Name: 'Uttar Pradesh', adminLevel2Name: 'Gautam Buddha Nagar', stored: { adminLevel1Name: 'Uttar Pradesh', adminLevel2Name: null, adminLevel3Name: 'Bindki' } } as unknown as InventoryRecord, { lat: 28.53, lng: 77.39 }, CITY_DISTRICTS.india) },
  ], PLACE_NAMES.india, [...CITY_DISTRICTS.india.cities.map(c => c.name), ...CITY_DISTRICTS.india.wholeStates])
  const at = (id: string) => placed.find(s => s.id === id)
  check(!placed.some(s => /^(maharashtra|telangana|andaman-and-nicobar-islands|uttar-pradesh|karnataka)$/.test(s.citySlug)), 'IN: a state is never a city')
  check(at('mah0')?.citySlug === 'mumbai', 'IN: a site with only "Maharashtra" in Mumbai is on the Mumbai page')
  check(at('tel0')?.citySlug === 'warangal', 'IN: a state-only site joins the nearest city')
  check(at('adr')?.citySlug === 'warangal', 'IN: a state-only site with no city near goes to the city its address names')
  check(!at('and'), 'IN: a state-only site with no city near or in its address is held back')
  check(at('noi0')?.citySlug === 'noida' && at('ghz0')?.citySlug === 'ghaziabad', 'IN: neighbouring cities stay two pages (Noida, Ghaziabad)')
  check(at('mys0')?.citySlug === 'mysuru', 'IN: production\'s "Mysore" is the Mysuru page')
  check(at('blg0')?.citySlug === 'belagavi' && at('bjp0')?.citySlug === 'vijayapura', 'IN: Belgaum is Belagavi and Karnataka\'s Bijapur is Vijayapura')
  // Production's accented spelling: Babaleshwar Bus Station, 22 km from Vijayapura, kept its own page (29 Dec).
  check(withCityDistricts({ id: 'bja', name: 'Site bja', adminLevel0Name: 'India', adminLevel1Name: 'Karnataka', adminLevel2Name: 'Bijāpur' } as unknown as InventoryRecord, { lat: 16.67, lng: 75.58 }, CITY_DISTRICTS.india).adminLevel1Name === 'Vijayapura', 'IN: "Bijāpur" with an accent is Vijayapura too')
  check(at('cgb0')?.citySlug === 'bijapur', 'IN: Chhattisgarh\'s Bijapur keeps its own name')
  check(at('bnk0')?.citySlug === 'noida', 'IN: a site with no district never takes its lower address level ("Bindki")')
  check(at('hry')?.citySlug === 'delhi', 'IN: a state-only site joins the nearest place, Delhi included (not Gurugram)')
  check(at('pmd0')?.citySlug === 'kolkata', 'IN: a wrongly named group inside a city still joins it by distance')
  check(at('stb')?.citySlug === 'noida' && at('stb')?.areaName !== 'Bindki' && at('st3')?.citySlug === 'noida' && at('st3')?.areaName !== 'Bindki', 'IN: an area never comes from the levels below the district ("Bindki" in Noida)')
  check(isTestRecord({ name: 'Himmatnagar Untitled Advertising' } as InventoryRecord) && !isTestRecord({ name: 'Titled Plaza' } as InventoryRecord), 'an "Untitled" name is a placeholder')
}

// Levels from the map point's OpenStreetMap address (Dinesh's check, 8 Dec 2026).
{
  const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  check(eq(mapLevels({ city: 'Bangkok', suburb: 'Phra Nakhon District', quarter: 'Wat Ratchabophit Subdistrict' }), ['Bangkok', 'Phra Nakhon', 'Wat Ratchabophit']), 'a city with no state is level 1, its districts level 2')
  check(eq(mapLevels({ city: 'North Jakarta', suburb: 'Kelapa Gading' })?.slice(0, 2), ['Jakarta', 'Kelapa Gading']), 'North Jakarta is Jakarta')
  check(eq(mapLevels({ region: 'Metro Manila', city: 'Taguig', city_district: 'District I', quarter: 'Fort Bonifacio' }), ['Metro Manila', 'Taguig', 'Fort Bonifacio']), 'Metro Manila: its cities are level 2, never "District I"')
  check(mapLevels({ province: 'Chiang Mai Province', city: 'Nong Pa Khrang Subdistrict Municipality', county: 'Mueang Chiang Mai District' })?.[1] === 'Chiang Mai', 'a Thai subdistrict council is not the city')
  check(mapLevels({ province: 'Nakhon Pathom Province', city: 'Nakhon Pathom City Municipality' })?.[0] === 'Nakhon Pathom', 'Province and Municipality are left off')
  check(mapLevels({ city: 'กรุงเทพ' }) === null && mapLevels(null) === null, 'no Latin name or no parts: the API levels stay')
  const rec = (id: string, lat: number, lng: number, parts: Record<string, string>) => ({ r: withMapLevels({ id, name: id, adminLevel0Name: 'Philippines', mapParts: parts } as unknown as InventoryRecord), s: { id, countryName: 'Philippines', cityName: '', citySlug: '', areaName: '', areaSlug: '', lat, lng } as unknown as PublicSite })
  const visayas = mapCities([0, 1, 2, 3, 4, 5].map(i => rec(`c${i}`, 10.31 + i * 0.002, 123.89, { region: 'Central Visayas', city: i < 4 ? 'Cebu City' : 'Mandaue' })).concat([0, 1, 2, 3, 4, 5].map(i => rec(`m${i}`, 14.55 + i * 0.002, 121.02, { region: 'Metro Manila', city: i < 2 ? 'Makati' : i < 4 ? 'Taguig' : 'Pasig' }))))
  check(visayas.filter(s => s.id.startsWith('m')).every(s => s.cityName === 'Metro Manila'), 'a region spread over several cities keeps its name')
  check(visayas.filter(s => s.id.startsWith('c')).every(s => s.cityName === 'Cebu City'), 'a compact region mostly in one city is that city')
}

// Indonesia and Vietnam (8 Dec 2026): place names from the map that are not cities.
{
  const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  check(mapLevels({ city: 'Desa Pamijen Kecamatan Sokaraja', municipality: 'Sokaraja', state: 'Central Java' })?.[1] === 'Sokaraja', 'a "Desa … Kecamatan …" name is not a city')
  check(eq(mapLevels({ municipality: 'Kecamatan Ulujadi', region: 'Palu', state: 'Central Sulawesi' }, true)?.slice(0, 3), ['Central Sulawesi', 'Palu', 'Ulujadi']), 'a kota below the state is the city, its kecamatan the district')
  check(mapLevels({ city: 'City of Medan', state: 'North Sumatra' })?.[1] === 'Medan', '"City of Medan" is Medan')
  check(regionBelowState([{ region: 'Palu', state: 'Central Sulawesi' }, { region: 'Badung', state: 'Bali' }]), 'Indonesia: the region is below the state')
  check(!regionBelowState([{ region: 'Western Visayas', state: 'Iloilo' }, { region: 'Western Visayas', state: 'Aklan' }]), 'the Philippines: one region holds several provinces')
  check(shortName('Cross-Floor_LCD_Doubleside_16/00:03:2D:44:22:BB:CC:DD:EE:FF', 40).length <= 40, 'a name with no spaces is still cut to fit')
  check(siteTitle({ name: 'Cross-Floor_LCD_Doubleside_16/00:03:2D:44:22:BB:CC:DD:EE:FF:00:11', format: null, areaName: 'Hà Nội', cityName: 'Hà Nội', areaSlug: 'ha-noi', citySlug: 'ha-noi' }).length <= 70, 'its title stays within 70 characters')
}

// Thai device names and code-only names (Rif, 17 Dec 2026)
check(displayName('Hat Yai111121Category signage06BC202513C1') === 'Hat Yai Digital Signage', 'a device name keeps its place and kind')
check(displayName('Samrong 2114001Kiosk06BC202515E3') === 'Samrong 2 Kiosk', 'a number that belongs to the place stays')
check(displayName('Lam Luk Ka 2111193TV signage06BC202513DD') === 'Lam Luk Ka 2 TV Screen', 'a TV device becomes a TV Screen')
check(displayName('E10-619-40271') === 'E10-619-40271', 'displayName leaves a code alone (the page names it)')
check(displayName('Highlands Coffee TTC Duy Tân- GA-529') === 'Highlands Coffee TTC Duy Tân- GA-529', 'an ordinary name with a code is untouched')
{
  const coded = toPublicSite({ ...SAMPLE_RECORDS[0], id: 'x-coded', name: 'E10-619-40271' }, SAMPLE_LEVELS.malaysia)!
  check(/^Digital Screen in |^Billboard in /.test(coded.name) && !coded.name.includes('40271'), 'a code-only name becomes its kind and area: ' + coded.name)
}

// Vietnam: owners' codes out of names (Rif, 17 Dec 2026); the same patterns stay elsewhere.
const vn = (n: string) => displayName(n, ['Vietnam'])
check(vn('Lotteria Hoàng Quốc Việt|391 Hoàng Quốc Việt, Nghĩa Tân') === 'Lotteria Hoàng Quốc Việt', 'VN pipe code: ' + vn('Lotteria Hoàng Quốc Việt|391 Hoàng Quốc Việt, Nghĩa Tân'))
check(vn('HCMQM2|68A Nguyen Hue, Ben Nghe Dist, HCM') === '68A Nguyen Hue, Ben Nghe Dist, HCM', 'VN code before pipe: ' + vn('HCMQM2|68A Nguyen Hue, Ben Nghe Dist, HCM'))
check(vn('Halo Building Nui Thanh-GS-3257') === 'Halo Building Nui Thanh', 'VN owner suffix: ' + vn('Halo Building Nui Thanh-GS-3257'))
check(vn('WIN hLCD,HaNoi-QTayHo, WIN2032 Packexim 49-15 An Duong Vuong QTayHo HaNoi') === 'Packexim 49-15 An Duong Vuong LCD Screen', 'VN hLCD: ' + vn('WIN hLCD,HaNoi-QTayHo, WIN2032 Packexim 49-15 An Duong Vuong QTayHo HaNoi'))
check(vn('KTV KGG Class C Lá Đỏ 51 Le Thi Hong Gam Vinh Thanh Ward|59391_300x600_banner') === 'Karaoke Lá Đỏ 51 Le Thi Hong Gam Vinh Thanh Ward', 'VN karaoke: ' + vn('KTV KGG Class C Lá Đỏ 51 Le Thi Hong Gam Vinh Thanh Ward|59391_300x600_banner'))
check(vn('PMCFJDJF hLCD,DaNang-QThanhKhe, DNPMC1562 186 D Le Duan, Tan Chinh, Thanh Khe_3705') === '186 D Le Duan, Tan Chinh, Thanh Khe LCD Screen', 'VN serial: ' + vn('PMCFJDJF hLCD,DaNang-QThanhKhe, DNPMC1562 186 D Le Duan, Tan Chinh, Thanh Khe_3705'))
check(vn('5B HA NOI - HAI PHONG Highway Km19+350-BZ-43(CB)') === '5B HA NOI - HAI PHONG Highway Km19+350', 'VN highway code: ' + vn('5B HA NOI - HAI PHONG Highway Km19+350-BZ-43(CB)'))
check(vn('1F Standee 10/00:03:2D:44:23:02') === '1F Standee', 'VN device address: ' + vn('1F Standee 10/00:03:2D:44:23:02'))
check(vn('PMC hLCD,HaNoi-QThanhXuan, PMC123 65 Nguyen Tuan PThanhXuan HaNoi') === '65 Nguyen Tuan LCD Screen', 'VN ward code: ' + vn('PMC hLCD,HaNoi-QThanhXuan, PMC123 65 Nguyen Tuan PThanhXuan HaNoi'))
check(displayName('Taxi-32', ['Singapore']) === 'Taxi-32', 'SG unchanged: ' + displayName('Taxi-32', ['Singapore']))
const inSize = (w: number, h: number, px: number, country = 'India') => plausibleSize({ id: 'x', name: 'x', adminLevel0Name: country, venues: [{ name: 'Outdoor' }], panels: [{ pixelWidth: px, pixelHeight: px, physicalWidth: w, physicalHeight: h }] } as never, w, h)
check(!inSize(20, 20, 972), 'IN size: 20 ft typed as metres is not shown')
check(!inSize(8, 8, 480), 'IN size: pixels too far apart is not shown')
check(inSize(6, 3, 1200), 'IN size: a real one stays')
check(inSize(20, 20, 972, 'Malaysia'), 'IN size: other countries unchanged')
const ind = (n: string) => displayName(n, ['India'])
check(ind('Lower Parel, Opp. Palladium Mall,-2') === 'Lower Parel, Opp. Palladium Mall', 'IN name: ' + ind('Lower Parel, Opp. Palladium Mall,-2'))
check(ind('RAJOURI GARDEN|181175') === 'Rajouri Garden', 'IN name: ' + ind('RAJOURI GARDEN|181175'))
check(ind('Pride Green Field | e02ad806-3d42-4633-be72-bcf3c6bc3ede') === 'Pride Green Field', 'IN name: ' + ind('Pride Green Field | e02ad806-3d42-4633-be72-bcf3c6bc3ede'))
check(ind('Suchak Hospital-EM742') === 'Suchak Hospital', 'IN name: ' + ind('Suchak Hospital-EM742'))
check(ind('SV Legacy-BB70') === 'SV Legacy', 'IN name: ' + ind('SV Legacy-BB70'))
check(ind('Post Office - Vasant Kunj-OSP-346') === 'Post Office - Vasant Kunj', 'IN name: ' + ind('Post Office - Vasant Kunj-OSP-346'))
check(ind('BB Lodha Primero') === 'Lodha Primero', 'IN name: ' + ind('BB Lodha Primero'))
check(ind('Kamla Mall - Lower Parel-121') === 'Kamla Mall - Lower Parel', 'IN name: ' + ind('Kamla Mall - Lower Parel-121'))
check(ind('Kolkata UTS/PRS,(DDIS UTS/PRS),555') === 'Kolkata Ticket Counter', 'IN name: ' + ind('Kolkata UTS/PRS,(DDIS UTS/PRS),555'))
check(ind('DutyFree | Vayu Bar') === 'DutyFree - Vayu Bar', 'IN name: ' + ind('DutyFree | Vayu Bar'))
check(ind('Huda City Sector-29') === 'Huda City Sector-29', 'IN name: ' + ind('Huda City Sector-29'))
check(ind('Hoarding on NH-48') === 'Hoarding on NH-48', 'IN name: ' + ind('Hoarding on NH-48'))
check(ind('Oberoi Splendor Tower 12') === 'Oberoi Splendor Tower 12', 'IN name: ' + ind('Oberoi Splendor Tower 12'))
console.log(bad ? `\n${bad} FAILED` : '\nall passed')
process.exit(bad ? 1 : 0)
