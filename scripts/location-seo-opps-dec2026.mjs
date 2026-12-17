// Location page SEO opportunities (Dg, 2026-12-07). Sanity-only.
// Pages at avg position 10–20 with 50+ impressions and <5 clicks (GSC 14 Nov–4 Dec): titles, descriptions
// and H1s moved to what buyers search (Semrush: outdoor advertising chicago 390/mo, billboard advertising nj 210,
// outdoor advertising dallas 260, outdoor advertising agency in mumbai 320, outdoor advertising abu dhabi 70,
// advertising companies in jeddah 90 …), plus 3 FAQs (Mumbai agency, Jeddah companies, Chicago cost).
// Backs up every touched document to scripts/backups/ before patching.
// Run: node --env-file=.env.local scripts/location-seo-opps-dec2026.mjs [--dry]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const DRY = process.argv.includes('--dry')
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})
const key = () => randomBytes(6).toString('hex')
const faq = (question, answer) => ({ _key: key(), question, answer })

const PAGES = {
  'city-us-chicago': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Chicago | DOOH & CTA',
      'seo.metaDescription': 'Book billboards and digital screens across Chicago, from the Loop and Michigan Avenue to CTA transit and O’Hare, bought direct or programmatically.',
      heroTitle: 'Billboard & Outdoor Advertising in Chicago',
    },
    faqs: [
      faq(
        'How much does billboard advertising cost in Chicago?',
        'It depends on the format, location, audience size and campaign length: a few weeks on screens in one neighborhood costs far less than a city-wide digital campaign across the Loop, major highways and CTA transit. Digital billboards can also be bought on an impression basis (CPM), so you pay for the audience delivered and can scale the budget up or down. Share your target areas, dates and budget and our team will send a Chicago media plan with rates and availability.'
      ),
    ],
  },
  'city-us-dallas': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Dallas–Fort Worth',
      'seo.metaDescription': 'Book billboards and digital screens across Dallas–Fort Worth, from Downtown and Uptown to DFW Airport and major highways. Get a media plan.',
      heroTitle: 'Billboard & Outdoor Advertising Across Dallas–Fort Worth',
    },
  },
  'city-us-new-jersey': {
    set: {
      'seo.metaTitle': 'Billboard & DOOH Advertising in New Jersey (NJ)',
      'seo.metaDescription': 'Book billboards and digital screens across New Jersey, from Newark and Jersey City to the Meadowlands and the Jersey Shore. Direct or programmatic.',
      heroTitle: 'Billboard & DOOH Advertising in New Jersey',
    },
  },
  'city-us-florida': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Florida | Miami & Orlando',
      'seo.metaDescription': 'Book billboards and digital outdoor screens in Miami, Orlando, Tampa Bay and Jacksonville, reaching residents and visitors. Get a Florida media plan.',
      heroTitle: 'Billboard & Outdoor Advertising Across Florida',
    },
  },
  'location-united-states': {
    set: {
      'seo.metaTitle': 'Billboard & DOOH Advertising Across the United States',
      'seo.metaDescription': 'Plan billboard and DOOH advertising across U.S. markets, from New York and Chicago to Dallas, LA and Florida, bought direct or programmatically.',
      heroTitle: 'Billboard & DOOH Advertising Across the United States',
    },
  },
  // Mumbai
  '7c1c7b0f-7edf-49aa-9103-9a765eee9ce7': {
    set: {
      'seo.metaTitle': 'Outdoor Advertising Agency in Mumbai | Hoardings & DOOH',
      'seo.metaDescription': 'Plan hoardings, billboards and digital screens across Mumbai with one outdoor advertising partner, planned on audience data and measured by screen.',
      heroTitle: 'Outdoor Advertising & Hoardings in Mumbai',
    },
    faqs: [
      faq(
        'How do I choose an outdoor advertising agency in Mumbai?',
        'Look for a partner that can show you the hoardings and digital screens available in the areas you need, explain the audience each site reaches, handle booking and approvals, and report what your campaign delivered. Moving Walls lets brands and agencies plan, book and measure outdoor advertising across many Mumbai media owners in one place, bought directly or programmatically. Share your target areas, dates and budget and our India team will send a Mumbai media plan.'
      ),
    ],
  },
  // Abu Dhabi (H1 already "Outdoor Advertising in Abu Dhabi")
  'c4556da3-e17a-49c3-96fe-6f1c5df51b6e': {
    set: {
      'seo.metaTitle': 'Outdoor Advertising in Abu Dhabi | Billboards & DOOH',
      'seo.metaDescription': 'Book billboards and digital screens across Abu Dhabi, from Yas Island and the Corniche to the CBD. Choose your sites and dates. Get a media plan.',
    },
  },
  // Jeddah
  '94a338bb-d918-42c5-b0ed-ebb6c4b56490': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Jeddah | Digital Screens',
      'seo.metaDescription': 'Advertise in Jeddah on digital billboards along major highways and waterfront hubs. Choose your sites and buy direct or programmatically. Get rates.',
      heroTitle: 'Billboard & Outdoor Advertising in Jeddah',
    },
    faqs: [
      faq(
        'Which advertising companies offer billboards in Jeddah?',
        'Billboards in Jeddah are owned and sold by outdoor media owners, and each one usually sells only its own sites. Moving Walls works with media owners in Saudi Arabia so you can plan, buy and measure digital billboards across Jeddah from one platform, directly or programmatically, without contacting each company separately. Tell us your target areas, dates and budget and our team will send a Jeddah media plan with available sites and rates.'
      ),
    ],
  },
  // Nagpur, Abuja, Ghana: H1 only
  '0263b854-a381-45b2-948e-2c7e70af426e': { set: { heroTitle: 'Billboard & Hoarding Advertising in Nagpur' } },
  'city-nigeria-abuja': { set: { heroTitle: 'Billboards & Outdoor Advertising in Abuja' } },
  'location-ghana': { set: { heroTitle: 'Billboards & Outdoor Advertising in Ghana' } },
}

const ids = Object.keys(PAGES)
const docs = await client.fetch('*[_id in $ids]', { ids })
if (docs.length !== ids.length) throw new Error(`expected ${ids.length} docs, got ${docs.length}`)
mkdirSync('scripts/backups', { recursive: true })
if (!DRY) writeFileSync(`scripts/backups/location-seo-opps-dec2026-${Date.now()}.json`, JSON.stringify(docs, null, 1))

const tx = client.transaction()
const log = []
for (const d of docs) {
  const cfg = PAGES[d._id]
  const p = { ...cfg.set }
  if (cfg.faqs) {
    const have = new Set((d.faqs || []).map((f) => f.question))
    const add = cfg.faqs.filter((f) => !have.has(f.question))
    if (add.length) p.faqs = [...(d.faqs || []), ...add]
  }
  tx.patch(d._id, { set: p })
  log.push(`${d._id} (${d.slug?.current}):`)
  if (p.heroTitle) log.push(`  H1:    "${d.heroTitle}" -> "${p.heroTitle}"`)
  if (p['seo.metaTitle']) log.push(`  title: "${d.seo?.metaTitle}" -> "${p['seo.metaTitle']}"`)
  if (p['seo.metaDescription']) log.push(`  desc:  -> "${p['seo.metaDescription']}"`)
  if (p.faqs) log.push(`  FAQs:  ${(d.faqs || []).length} -> ${p.faqs.length}`)
}
console.log(log.join('\n'))
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
