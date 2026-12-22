// The Kuala Lumpur guide, for every other place (Rif, 30 Nov 2026: "make sure that
// the city pages are all the same just like Kuala Lumpur one", areas too). A place
// with a written guide keeps it; every other city and area gets the same shape
// here, built from its own sites, so a new place in the API is complete at once.
//
// What a sentence here may say: a count or a name taken from the sites, or what is
// true of any site of that kind (a mall screen reaches shoppers). Nothing about a
// place's traffic, size or importance, except the one-paragraph note in
// data/place-notes.ts, which holds common public knowledge only.

import type { PublicSite } from '@/lib/inventory/types'
import type { GuideCity, GuideDraft, GuideFormat, GuideMoment, GuidePerson } from '@/data/country-guide-drafts'
import type { AreaGuideDraft } from '@/data/area-guide-drafts'
import { COUNTRY_GUIDE_DRAFTS } from '@/data/country-guide-drafts'
import { CITY_GUIDE_DRAFTS } from '@/data/city-guide-drafts'
import { PLACE_NOTES, PLACE_MOMENTS } from '@/data/place-notes'
import { kindOf, type SiteKind } from '@/lib/inventory/typicalPersonas'

const num = (n: number) => n.toLocaleString('en-US')
const n = (x: number, one: string, many = `${one}s`) => `${num(x)} ${x === 1 ? one : many}`
const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
const the = (road: string) => /Expressway$/.test(road) ? `the ${road}` : road
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const isDigital = (s: PublicSite) => /digital|led/i.test(`${s.format ?? ''} ${s.displayFormat ?? ''}`)
function count<T>(xs: T[]): [T, number][] { const m = new Map<T, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]) }

/** What each kind of site is called, what it does for a plan, and who it suits. */
const KIND: Record<SiteKind, { digital: string; classic: string; plural: string; meets: string; jobD: string; jobC: string; best: string[] }> = {
  road: { digital: 'Roadside LED', classic: 'Roadside billboard', plural: 'roadside sites', meets: 'drivers and commuters', jobD: 'On the main roads. Change the message by the hour.', jobC: 'On the main roads. One printed design, held for weeks.', best: ['Commuter reach', 'High frequency'] },
  transit: { digital: 'Transit screen', classic: 'Transit media', plural: 'transit sites', meets: 'passengers', jobD: 'At stations and terminals, where people wait and look.', jobC: 'At stations and terminals, for daily passengers.', best: ['Daily passengers', 'Students'] },
  mall: { digital: 'Mall screen', classic: 'Mall panel', plural: 'mall sites', meets: 'shoppers', jobD: 'Inside malls and shops, the last message before the purchase.', jobC: 'Inside malls and shops, close to the till.', best: ['Shoppers', 'Retail'] },
  office: { digital: 'Office building screen', classic: 'Office building panel', plural: 'office building sites', meets: 'office workers and visitors', jobD: 'In lobbies and lifts, seen every working day.', jobC: 'In and around office buildings, seen every working day.', best: ['Professionals', 'B2B'] },
  campus: { digital: 'Campus screen', classic: 'Campus panel', plural: 'campus sites', meets: 'students and staff', jobD: 'On campus, for students through the term.', jobC: 'On campus, for students through the term.', best: ['Students', 'Young adults'] },
  travel: { digital: 'Airport and terminal screen', classic: 'Airport and terminal panel', plural: 'airport and terminal sites', meets: 'travellers', jobD: 'For people arriving and leaving, with time to look.', jobC: 'For people arriving and leaving, with time to look.', best: ['Travellers', 'Tourists'] },
  leisure: { digital: 'Leisure venue screen', classic: 'Leisure venue panel', plural: 'leisure sites', meets: 'people out for leisure', jobD: 'At cinemas, sports and dining venues, in people’s own time.', jobC: 'At cinemas, sports and dining venues, in people’s own time.', best: ['Families', 'Young adults'] },
  local: { digital: 'Neighbourhood screen', classic: 'Neighbourhood panel', plural: 'neighbourhood sites', meets: 'local residents', jobD: 'Close to home, at clinics, stores and shared areas.', jobC: 'Close to home, at clinics, stores and shared areas.', best: ['Residents', 'Families'] },
}
const siteKind = (s: PublicSite) => kindOf(s.venueType, s.displayFormat)
const kindsOf = (sites: PublicSite[]) => count(sites.map(siteKind))

/** Road names as the inventory writes them, in one spelling ("Jln" = "Jalan"). Directions and junction halves are left out. */
const ROAD = /\b(?:Jalan|Jln\.?|Lebuhraya|Lebuh Raya|Lebuh|Persiaran|Lingkaran)\s+(?:(?:Dr|Dato|Datuk|Tun)\.?\s+)?[A-Z][A-Za-z'’]*(?:\.?\s+(?:[A-Z][A-Za-z'’]+|\d{1,2}\b))*/g
const NOT_ROAD = /\b(junction|towards?|near|facing|opposite|exit|toll|screen|billboard|unipole|gantry|bridge|traffic|lights?|roundabout|from|heading|menuju|arah|rhs|lhs|nb|sb)\b/i
export function roadsOf(sites: PublicSite[]): { name: string; sites: PublicSite[] }[] {
  const by = new Map<string, Map<string, PublicSite>>()
  for (const s of sites) for (const m of `${s.name} | ${s.address ?? ''}`.matchAll(ROAD)) {
    const name = m[0].replace(/^Jln\.?/, 'Jalan').replace(/^Lebuh Raya/, 'Lebuhraya').replace(/\s+/g, ' ').trim()
      .replace(/^Lebuhraya Utara(?: Selatan)?$/, 'North–South Expressway')
    // "Jalan By", "Jalan SS": the rest of the name was cut off in the inventory.
    if (/ [A-Za-z]{1,2}$/.test(name)) continue
    if (NOT_ROAD.test(name) || name.length > 34 || name.split(' ').length < 2 || (name === name.toUpperCase())) continue
    const k = by.get(name) ?? new Map(); k.set(s.id, s); by.set(name, k)
  }
  return [...by.entries()].map(([name, m]) => ({ name, sites: [...m.values()] })).sort((a, b) => b.sites.length - a.sites.length || a.name.localeCompare(b.name))
}
const middle = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
/** A pin in the middle of the sites that have one. */
function pinOf(sites: PublicSite[]): { lat: number; lng: number } | null {
  const geo = sites.filter(s => s.lat != null && s.lng != null)
  return geo.length ? { lat: middle(geo.map(s => s.lat!)), lng: middle(geo.map(s => s.lng!)) } : null
}
function chips(sites: PublicSite[]): string[] {
  const out: string[] = []
  for (const [k] of kindsOf(sites)) for (const b of KIND[k].best) if (!out.includes(b)) out.push(b)
  return out.slice(0, 3)
}
function mix(sites: PublicSite[]): string {
  const d = sites.filter(isDigital).length, c = sites.length - d
  return list([c ? n(c, 'static billboard') : '', d ? n(d, 'digital screen') : ''].filter(Boolean))
}

/** A site's area counts only with a trusted pin: without one it is the API's stored district, which is often wrong. */
const confirmed = (s: PublicSite) => s.lat != null && s.lng != null
/**
 * A name worth featuring says where the site is: it shares a word with its area, city or address.
 * Test records made with invented people's names ("Eric Dunn", Nov 2026) do not.
 */
const namesAPlace = (s: PublicSite) => {
  const words = (t: string) => t.toLowerCase().match(/[a-z]{4,}/g) ?? []
  const here = new Set(words(`${s.areaName} ${s.cityName} ${s.address ?? ''}`))
  return words(s.name).some(w => here.has(w)) || /\b(?:jalan|jln|lebuh|persiaran|mall|plaza|airport|station|terminal|highway|expressway|km)\b/i.test(s.name)
}

/** One card per real place: the areas with a pin, then the main roads, then single sites, to a full row of six (or three). */
function placeCards(sites: PublicSite[], own: { name: string; slug: string }, withAreas: boolean): GuideCity[] {
  const cards: GuideCity[] = [], used = new Set([own.name.toLowerCase()])
  const add = (name: string, group: PublicSite[], body: string) => {
    if (cards.length >= 6 || used.has(name.toLowerCase())) return
    // Without a trusted pin the card still shows; only the map leaves it out (NaN, CountryGuide).
    used.add(name.toLowerCase()); cards.push({ name, ...(pinOf(group) ?? { lat: NaN, lng: NaN }), body, bestFor: chips(group) })
  }
  if (withAreas) {
    const by = new Map<string, PublicSite[]>()
    for (const s of sites) if (s.areaSlug !== own.slug && confirmed(s)) by.set(s.areaName, [...(by.get(s.areaName) ?? []), s])
    for (const [name, group] of [...by.entries()].filter(([, g]) => g.length >= 3).sort((a, b) => b[1].length - a[1].length)) {
      const roads = roadsOf(group).slice(0, 2).map(r => r.name)
      add(name, group, `${mix(group)} to plan${roads.length ? `, including sites on ${list(roads.map(the))}` : ''}. Open the area to see each one with its photo, format and size.`)
    }
  }
  for (const r of roadsOf(sites)) if (r.sites.length >= 2) {
    if (cards.some(c => r.name.startsWith(`${c.name} `))) continue
    const where = !r.sites.every(confirmed) || r.sites.some(x => x.areaName !== r.sites[0].areaName) || r.sites[0].areaName.toLowerCase() === own.name.toLowerCase() || !withAreas ? '' : ` in ${r.sites[0].areaName}`
    add(r.name, r.sites, `${mix(r.sites)} on or beside ${the(r.name)}${where}, where they meet ${KIND[kindsOf(r.sites)[0][0]].meets}.`)
  }
  for (const s of sites) if (s.photos.length && s.name.length <= 48 && namesAPlace(s)) {
    const k = KIND[siteKind(s)]
    add(s.name, [s], `${isDigital(s) ? k.digital : k.classic}${s.size ? `, ${s.size}` : ''}. ${isDigital(s) ? k.jobD : k.jobC}`)
  }
  return cards.length > 3 && cards.length < 6 ? cards.slice(0, 3) : cards
}

const GENERAL: GuidePerson[] = [
  { name: 'Daily commuters', icon: 'driver', who: 'People travelling between home and work along the same roads.', when: 'Weekdays, both rush hours' },
  { name: 'Local residents', icon: 'resident', who: 'People who live nearby and pass the same sites every week.', when: 'Every day' },
  { name: 'Families', icon: 'family', who: 'Parents and children on errands and days out.', when: 'Weekends and school holidays' },
  { name: 'Shoppers', icon: 'shopper', who: 'People on their way to shops, markets and malls.', when: 'Evenings and weekends' },
  { name: 'Working professionals', icon: 'office', who: 'People going to and from their workplaces.', when: 'Working days' },
  { name: 'Visitors', icon: 'tourist', who: 'People in town for a trip, a festival or family.', when: 'Holiday seasons and weekends' },
]
const PEOPLE: Record<SiteKind, GuidePerson[]> = {
  road: [{ name: 'Drivers and passengers', icon: 'driver', who: 'People on the roads the billboards face, on the same route every day.', when: 'Weekdays, both rush hours' }],
  transit: [{ name: 'Public transport users', icon: 'commuter', who: 'People waiting at and passing through stations and terminals.', when: 'Both rush hours' }],
  mall: [{ name: 'Shoppers', icon: 'shopper', who: 'People shopping and eating where the mall and retail sites are.', when: 'Evenings and weekends' }],
  office: [{ name: 'Office workers', icon: 'office', who: 'Staff and visitors of the buildings the screens are in.', when: 'Working days' }],
  campus: [{ name: 'Students', icon: 'student', who: 'Students and staff on the campuses with sites.', when: 'Term time, weekdays' }],
  travel: [{ name: 'Travellers', icon: 'traveller', who: 'People arriving and leaving through the airport and terminals.', when: 'Every day, with holiday peaks' }],
  leisure: [{ name: 'Leisure visitors', icon: 'nightlife', who: 'People out for films, sport and meals at the venues with sites.', when: 'Evenings and weekends' }],
  local: [{ name: 'Local residents', icon: 'resident', who: 'People at the clinics, stores and shared areas near home.', when: 'Every day' }],
}
function peopleCards(sites: PublicSite[]): GuidePerson[] {
  const out: GuidePerson[] = []
  for (const p of [...kindsOf(sites).flatMap(([k]) => PEOPLE[k]), ...GENERAL]) if (out.length < 6 && !out.some(x => x.name === p.name || (x.icon === p.icon))) out.push(p)
  return out
}

/** Format cards counted by kind and by digital or static: four, or eight, so rows stay full (fewer only when the place has fewer). */
function formatCards(sites: PublicSite[]): (GuideFormat & { sites: number })[] {
  const groups = count(sites.map(s => `${siteKind(s)}|${isDigital(s) ? 'd' : 'c'}`)).map(([g, sites]) => {
    const [k, t] = g.split('|') as [SiteKind, string]
    return { name: t === 'd' ? KIND[k].digital : KIND[k].classic, job: t === 'd' ? KIND[k].jobD : KIND[k].jobC, sites }
  })
  return groups.slice(0, groups.length >= 8 ? 8 : groups.length >= 6 ? 6 : groups.length)
}

/** A country whose calendar isn't the one below names its own (India, 22 Dec 2026: its pages said Chinese New Year). */
const SEASON_TEXT: Record<string, (place: string) => string[]> = {
  india: place => [
    `When you advertise in ${place} matters as much as where. Navratri, Durga Puja and Diwali make October and November the busiest months for advertisers in most of India, and the wedding season follows, so the most wanted sites are booked early.`,
    `Diwali and most other festivals move each year, so plan against the actual dates. The IPL cricket season and the Independence Day sales are the other peaks. Outside them the same sites in ${place} are easier to secure, and a longer booking builds steady frequency.`,
  ],
}
function seasonText(countrySlug: string, place: string): string[] {
  if (SEASON_TEXT[countrySlug]) return SEASON_TEXT[countrySlug](place)
  return [
    `When you advertise in ${place} matters as much as where. Demand follows the festive calendar: Chinese New Year, Ramadan and Hari Raya, and the year-end school holidays are the busiest periods, so the most wanted sites are booked early.`,
    `Ramadan moves about eleven days earlier each year, so plan against the actual dates. Outside the peaks the same sites in ${place} are easier to secure, and a longer booking builds steady frequency.`,
  ]
}
/** The calendar's five rows: the country's own, with the place's public holiday or season in front. */
function momentsFor(countrySlug: string, citySlug: string): GuideMoment[] {
  const country = COUNTRY_GUIDE_DRAFTS[countrySlug]?.moments ?? []
  return [...(PLACE_MOMENTS[`${countrySlug}/${citySlug}`] ?? []), ...country].slice(0, 5)
}

const bookFaq = (place: string) => ({ q: `How much does billboard advertising in ${place} cost?`, a: 'It depends on the site, the format, the dates and how long you book. Start an instant proposal to get an indicative range for the sites you choose, and a planner confirms availability.' })
const formatFaq = (place: string, sites: PublicSite[]) => ({ q: `Which outdoor advertising formats are available in ${place}?`, a: `${list(formatCards(sites).slice(0, 4).map(f => `${lower(f.name)} (${num(f.sites)})`)).replace(/^./, c => c.toUpperCase())}. The site list on this page shows every format you can plan, with a photo of each site.` })

/** A city's guide, in the shape of Kuala Lumpur's. Null without sites. */
export function generatedCityGuide(countrySlug: string, citySlug: string, city: string, sites: PublicSite[]): GuideDraft | null {
  // Every city with sites gets a guide, written country guide or not (Singapore and Vietnam have
  // none; without this their city pages lost the guide, FAQ, logos and closing banner. Dinesh, 8 Dec 2026).
  if (!sites.length) return null
  const written = COUNTRY_GUIDE_DRAFTS[countrySlug]?.audiences.cities.find(c => c.name.toLowerCase() === city.toLowerCase())?.body
  const note = written ?? PLACE_NOTES[`${countrySlug}/${citySlug}`]
  const areas = count(sites.filter(s => s.areaSlug !== citySlug && confirmed(s)).map(s => s.areaName)).filter(([, c]) => c >= 3)
  const roads = roadsOf(sites).filter(r => r.sites.length >= 2).slice(0, 3).map(r => r.name)
  const kinds = kindsOf(sites)
  const cards = placeCards(sites, { name: city, slug: citySlug }, true)
  return {
    status: 'draft',
    digital: [
      `Billboard advertising in ${city} covers ${n(sites.length, 'site')} you can plan with Moving Walls: ${mix(sites)}.${roads.length ? ` Sites stand on roads such as ${list(roads.map(the))}.` : ''}`,
      ...(note ? [note] : []),
      `Every site is ${sites.some(confirmed) ? 'on the map' : 'in the list'} above with its photo, format and size. A ${city} plan usually pairs one format for reach with one close to the moment of decision, held together in a single proposal.`,
    ],
    audiences: {
      intro: [
        `Where you advertise in ${city} decides who sees you.${areas.length > 1 ? ` The largest groups of sites are in ${list(areas.slice(0, 3).map(([a, c]) => `${a} (${num(c)})`))}.` : roads.length ? ` Many of the sites line ${list(roads.slice(0, 2).map(the))}.` : ''}`,
        `Pick the place by the people you want to reach, then choose the format that suits how they move through it.`,
      ],
      cities: cards,
    },
    people: { intro: [`Who you reach in ${city} depends on the kind of site: ${list(kinds.slice(0, 3).map(([k, c]) => `${KIND[k].plural} (${num(c)})`))} each meet people at a different moment. These are the audiences typical of sites like these.`], list: peopleCards(sites) },
    formats: { intro: [`Outdoor advertising formats in ${city} range across ${list(kinds.slice(0, 3).map(([k]) => KIND[k].plural))}. Digital screens can change the message by time of day; static billboards hold one design for the whole booking.`], list: formatCards(sites) },
    seasons: seasonText(countrySlug, city),
    moments: momentsFor(countrySlug, citySlug),
  }
}

export function generatedCityFaqs(countrySlug: string, citySlug: string, city: string, sites: PublicSite[]): { question: string; answer: string }[] {
  if (!sites.length) return []
  const d = sites.filter(isDigital).length
  const places = placeCards(sites, { name: city, slug: citySlug }, true).slice(0, 4).map(c => c.name)
  const f = formatFaq(city, sites), b = bookFaq(city)
  return [
    ...(places.length ? [{ question: `Where are the billboards in ${city}?`, answer: `Sites you can plan include ${list(places.map(the))}. ${sites.some(confirmed) ? `The map on this page shows the sites in ${city}.` : `The list on this page shows every site in ${city}.`}` }] : []),
    { question: `How many outdoor advertising sites are there in ${city}?`, answer: `You can plan ${n(sites.length, 'site')} in ${city} with Moving Walls today: ${mix(sites)}.` },
    { question: f.q, answer: f.a },
    { question: b.q, answer: b.a },
    { question: d ? `Can I change my ad in ${city} during the campaign?` : `How long can I book a billboard in ${city}?`, answer: d ? 'Yes, on digital screens: the message can change by time of day or be replaced while the campaign runs. A static billboard carries one printed design for the whole booking.' : 'Static billboards are usually booked by the month, with artwork printed and installed before the start date. A planner confirms the dates for the sites you choose.' },
  ]
}

/** The slots Kuala Lumpur fills from the CMS, for a place whose own page leaves them empty. */
export const generatedMediaTypes = (sites: PublicSite[]) => {
  const icon = (name: string) => /mall/i.test(name) ? 'mall' : /transit|airport/i.test(name) ? 'transit' : 'digital'
  return formatCards(sites).slice(0, 4).map(f => ({ name: f.name, icon: icon(f.name), description: f.job }))
}
export const generatedBillboards = (sites: PublicSite[]) => {
  const out: PublicSite[] = []
  for (const s of sites) if (s.photos.length && s.name.length <= 60 && namesAPlace(s) && !out.some(o => o.photos[0] === s.photos[0] || o.name === s.name)) { out.push(s); if (out.length === 3) break }
  return out.length === 3 ? out.map(s => ({ name: s.name, location: s.areaSlug === s.citySlug ? s.cityName : `${s.areaName}, ${s.cityName}`, reach: s.audience?.reach ?? '', impressions: s.audience?.impressions ?? '', description: `${isDigital(s) ? KIND[siteKind(s)].digital : KIND[siteKind(s)].classic}${s.size ? `, ${s.size}` : ''}`, image: s.photos[0] })) : []
}

/** An area's guide and FAQ, in the shape of KLCC's and Bukit Bintang's. */
export function generatedAreaGuide(countrySlug: string, citySlug: string, area: string, areaSlug: string, city: string, sites: PublicSite[]): AreaGuideDraft | null {
  if (!sites.length || !COUNTRY_GUIDE_DRAFTS[countrySlug]) return null
  const written = CITY_GUIDE_DRAFTS[`${countrySlug}/${citySlug}`]?.audiences.cities.find(c => c.name.toLowerCase() === area.toLowerCase())?.body
  const note = written ?? (areaSlug === citySlug ? PLACE_NOTES[`${countrySlug}/${citySlug}`] : undefined)
  const roads = roadsOf(sites), digital = sites.filter(isDigital).length, formats = formatCards(sites), kinds = kindsOf(sites)
  const here = areaSlug === citySlug ? area : `${area}, ${city}`
  const cards = placeCards(sites, { name: area, slug: areaSlug }, false)
  return {
    status: 'draft',
    facts: [
      { value: num(sites.length), label: sites.length === 1 ? 'site to plan' : 'sites to plan' },
      { value: num(digital), label: digital === 1 ? 'digital screen' : 'digital screens' },
      { value: num(formats.length), label: formats.length === 1 ? 'kind of site' : 'kinds of site' },
      roads.length ? { value: num(roads.length), label: roads.length === 1 ? 'named road with sites' : 'named roads with sites' } : { value: num(sites.length - digital), label: 'static billboards' },
    ],
    digital: [
      `Billboard advertising in ${here} gives you ${n(sites.length, 'site')} to choose from: ${mix(sites)}.`,
      ...(note ? [note] : []),
      `${roads.length ? `Sites stand on ${list(roads.slice(0, 3).map(r => the(r.name)))}. ` : ''}Open Details on any site for its screen specifications, or add it to a proposal to check availability for your dates.`,
    ],
    audiences: { intro: [`What draws people to ${area} is where they live, work and shop, and the roads between. These are the places in ${area} where you can advertise.`, 'Choose the spot your customers pass most often, then add a second one for frequency.'], cities: cards },
    people: { intro: [`Who you reach in ${area} depends on the kind of site: ${list(kinds.slice(0, 3).map(([k, c]) => `${KIND[k].plural} (${num(c)})`))}. These are the audiences typical of sites like these.`], list: peopleCards(sites) },
    formats: { intro: [`Advertising formats in ${area} include ${list(formats.slice(0, 3).map(f => lower(f.name)))}. The list above shows every site with its photo and size.`], list: formats },
    seasons: seasonText(countrySlug, area),
    moments: momentsFor(countrySlug, citySlug),
    faqs: [
      bookFaq(area), formatFaq(area, sites),
      { q: `How many billboards are there in ${area}?`, a: `You can plan ${n(sites.length, 'site')} in ${here} with Moving Walls today: ${mix(sites)}.` },
      { q: `How do I book a billboard in ${area}?`, a: 'Add the sites you like to a proposal, with your dates and audience. A planner checks availability, confirms the artwork size for each site and books them in one plan.' },
    ],
  }
}
