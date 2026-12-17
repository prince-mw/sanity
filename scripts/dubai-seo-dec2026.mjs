// Dubai page SEO push (Dg, 2026-12-07). Sanity-only.
// "billboard advertising dubai" (1,300/mo ae) at #9–10 with 0 clicks; "outdoor advertising dubai" (1,300/mo) not in top 100.
// Step 1: description + H1.  Step 2: 3 text sections (formats, how to book, cost) + 3 FAQs.
// Step 3: internal links to the Dubai page — UAE page Dubai card, UAE DOOH guide anchor text, 2 blog posts.
// Backs up every touched document to scripts/backups/ before patching.
// Run: node --env-file=.env.local scripts/dubai-seo-dec2026.mjs [--dry]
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
const DUBAI_URL = 'https://www.movingwalls.com/locations/uae/dubai'

// Portable Text helpers. A paragraph is a list of parts: plain strings, ['b', text] for bold, ['a', text, href] for links.
const block = (parts, extra = {}) => {
  const markDefs = []
  const children = parts.map((p) => {
    if (typeof p === 'string') return { _type: 'span', _key: key(), marks: [], text: p }
    if (p[0] === 'b') return { _type: 'span', _key: key(), marks: ['strong'], text: p[1] }
    const k = key()
    markDefs.push({ _type: 'link', _key: k, href: p[2] })
    return { _type: 'span', _key: key(), marks: [k], text: p[1] }
  })
  return { _type: 'block', _key: key(), style: 'normal', markDefs, children, ...extra }
}
const bullet = (parts) => block(parts, { listItem: 'bullet', level: 1 })
const num = (parts) => block(parts, { listItem: 'number', level: 1 })
const textBlock = (heading, content, backgroundColor) => ({ _type: 'textBlock', _key: key(), heading, content, alignment: 'left', maxWidth: 'medium', backgroundColor })
const faq = (question, answer) => ({ _key: key(), question, answer })

const SECTIONS = [
  textBlock('Outdoor Advertising in Dubai: Formats and Where They Work', [
    block(['Outdoor advertising in Dubai covers far more than roadside billboards. Brands can combine large LED screens on the city’s main highways with digital screens in malls, on public transport and at the airport, choosing each format for the audience and moment it reaches.']),
    bullet([['b', 'Roadside billboards and LED screens: '], 'Sheikh Zayed Road, Al Khail Road and the routes into Dubai Hills carry heavy commuter and business traffic every day, which makes them the backbone of most Dubai billboard campaigns.']),
    bullet([['b', 'Mall and retail media: '], 'digital screens in atriums, food courts and cinema areas reach shoppers close to the point of purchase.']),
    bullet([['b', 'Transit advertising: '], 'metro stations, bus shelters and taxi branding reach residents and visitors as they move around the city.']),
    bullet([['b', 'Airport advertising: '], 'screens and displays at check-in, departures and baggage claim reach international and business travellers.']),
    block(['Through Moving Walls you can access 24 digital screens across 12 premium locations in Dubai, with an estimated 25.2M impressions a month, and plan them alongside the other formats above in one campaign.']),
  ], 'gray'),
  textBlock('How to Book a Billboard in Dubai', [
    block(['Booking outdoor advertising in Dubai takes four steps:']),
    num([['b', 'Share your brief: '], 'tell us your audience, preferred areas, campaign dates and budget.']),
    num([['b', 'Get a site shortlist: '], 'we recommend billboards and digital screens that match your audience, with estimated reach for each site.']),
    num([['b', 'Approve your creative and book: '], 'advertisements in Dubai need the relevant permit before they are displayed, and media owners’ content guidelines apply. We check these with you before your campaign goes live.']),
    num([['b', 'Launch and measure: '], 'your campaign runs on the dates you choose, and you get reporting on what it delivered.']),
    block(['Campaigns can be bought directly or programmatically, and can extend to Abu Dhabi, Sharjah and ', ['a', 'other UAE markets', 'https://www.movingwalls.com/locations/uae'], '.']),
  ], 'white'),
  textBlock('How Much Does Billboard Advertising Cost in Dubai?', [
    block(['The cost of billboard advertising in Dubai depends on the location, format, audience size and how long your campaign runs. A large LED screen on Sheikh Zayed Road costs more than a screen in a single mall, and a month-long campaign costs more than a one-week burst.']),
    block(['Digital billboards make budgets more flexible. Each screen shows 10-second spots for 19 hours a day, so you can buy a share of the screen time rather than a whole site, and programmatic buying lets you pay on an impression basis (CPM) for the audience delivered. That makes it possible to start with a smaller budget and scale up.']),
    block(['Share your target areas, dates and budget and our Dubai team will send a media plan with rates and availability.']),
  ], 'gray'),
]

const FAQS = [
  faq('How much does billboard advertising cost in Dubai?', 'It depends on the location, format, audience size and campaign length. Digital billboards can also be bought as a share of screen time or on an impression basis (CPM), so you pay for the audience delivered and can start with a smaller budget. Share your target areas, dates and budget and our Dubai team will send a media plan with rates.'),
  faq('How do I book a billboard in Dubai?', 'Share your audience, preferred areas, dates and budget, and we send a shortlist of suitable billboards and digital screens with estimated reach. You approve the creative, which needs the relevant advertising permit before it is displayed, and the campaign goes live with reporting on what it delivered. You can book directly or programmatically.'),
  faq('Which outdoor advertising companies operate in Dubai?', 'Billboards and screens in Dubai are owned and sold by several outdoor media owners, and agencies book across them for their clients. Moving Walls lets you plan, buy and measure digital billboards across Dubai from one platform, directly or programmatically, without contacting each media owner separately. Tell us your goals and our team will recommend the right mix of sites.'),
]

const DUBAI = await client.fetch('*[_type=="locationCity" && slug.current=="dubai" && country->slug.current=="uae"][0]')
const UAE = await client.fetch('*[_type=="location" && slug.current=="uae"][0]')
const POSTS = await client.fetch('*[_type=="blogPost" && slug.current in $s]', { s: ['digital-ooh-advertising-in-the-uae-a-guide-to-dooh', 'crypto-brands-ooh-advertising', 'high-intent-dooh-environments-media-planner-guide'] })
if (!DUBAI || !UAE || POSTS.length !== 3) throw new Error('missing docs')
const drafts = await client.fetch('*[_id in $ids]{_id}', { ids: [DUBAI, UAE, ...POSTS].map((d) => 'drafts.' + d._id) })
if (drafts.length) throw new Error('open drafts: ' + drafts.map((d) => d._id).join(', '))

mkdirSync('scripts/backups', { recursive: true })
if (!DRY) writeFileSync(`scripts/backups/dubai-seo-dec2026-${Date.now()}.json`, JSON.stringify([DUBAI, UAE, ...POSTS], null, 1))
const tx = client.transaction()
const log = []

// --- Dubai page
{
  const p = { 'seo.metaDescription': 'Book billboards and LED screens in Dubai on Sheikh Zayed Road, Dubai Marina and JBR: 24 digital screens and 25.2M monthly impressions. Get rates.', heroTitle: 'Billboard & Outdoor Advertising in Dubai' }
  const secs = JSON.parse(JSON.stringify(DUBAI.sections || []))
  if (!secs.some((s) => s.heading === SECTIONS[0].heading)) {
    const at = secs.findIndex((s) => s._type === 'featureGrid')
    if (at < 0) throw new Error('Dubai featureGrid not found')
    secs.splice(at + 1, 0, ...SECTIONS)
    const logo = secs.find((s) => s._type === 'logoCarousel')
    if (logo) logo.backgroundColor = 'white' // keep grey/white alternating after the new grey section
    p.sections = secs
  }
  const have = new Set((DUBAI.faqs || []).map((f) => f.question))
  const add = FAQS.filter((f) => !have.has(f.question))
  if (add.length) p.faqs = [...(DUBAI.faqs || []), ...add]
  tx.patch(DUBAI._id, { set: p })
  log.push(`Dubai (${DUBAI._id}): H1 "${DUBAI.heroTitle}" -> "${p.heroTitle}"; desc; sections ${DUBAI.sections.length} -> ${(p.sections || DUBAI.sections).length}; FAQs ${(DUBAI.faqs || []).length} -> ${(p.faqs || DUBAI.faqs).length}`)
}

// --- UAE page: link under the Dubai card in the city grid
{
  const secs = JSON.parse(JSON.stringify(UAE.sections))
  const e = secs.find((s) => s._type === 'customEmbed' && s.code?.includes('<h3>Billboards in Dubai</h3>'))
  if (!e) throw new Error('UAE Dubai card not found')
  if (!e.code.includes('href="/locations/uae/dubai"')) {
    const h = e.code.indexOf('<h3>Billboards in Dubai</h3>')
    const end = e.code.indexOf('</p>', h) + 4
    const LINK = '\n          <p style="margin-top:12px"><a href="/locations/uae/dubai" style="color:#2F5FE0;font-weight:600;text-decoration:none">Explore billboard &amp; outdoor advertising in Dubai →</a></p>'
    e.code = e.code.slice(0, end) + LINK + e.code.slice(end)
    tx.patch(UAE._id, { set: { sections: secs } })
    log.push(`UAE (${UAE._id}): link added under the Dubai card`)
  }
}

// --- Blog posts
// Split the first unlinked span in a block containing ctx so `word` becomes a link.
function linkWord(content, ctx, word, href) {
  for (const b of content) {
    if (b._type !== 'block') continue
    const text = b.children.map((c) => c.text).join('')
    if (!text.includes(ctx)) continue
    const linked = new Set((b.markDefs || []).map((d) => d._key))
    const i = b.children.findIndex((c) => !c.marks?.some((m) => linked.has(m)) && c.text.includes(word))
    if (i < 0) return false
    const c = b.children[i], at = c.text.indexOf(word), k = key()
    b.markDefs = [...(b.markDefs || []), { _type: 'link', _key: k, href }]
    b.children.splice(i, 1, ...[
      { ...c, _key: key(), text: c.text.slice(0, at) },
      { ...c, _key: key(), text: word, marks: [...(c.marks || []), k] },
      { ...c, _key: key(), text: c.text.slice(at + word.length) },
    ].filter((x) => x.text))
    return true
  }
  return false
}
for (const post of POSTS) {
  const content = JSON.parse(JSON.stringify(post.content))
  let changed = false
  if (post.slug.current === 'digital-ooh-advertising-in-the-uae-a-guide-to-dooh') {
    const b = content.find((x) => x._type === 'block' && x.children.map((c) => c.text).join('') === 'Digital billboards in Dubai are an important part of the city\'s advertising ecosystem.')
    if (b) {
      const ld = b.markDefs.find((d) => d.href === DUBAI_URL)
      if (!ld) throw new Error('guide link not found')
      b.children = [
        { _type: 'span', _key: key(), marks: [ld._key], text: 'Billboard and outdoor advertising in Dubai' },
        { _type: 'span', _key: key(), marks: [], text: ' is an important part of the city\'s advertising ecosystem.' },
      ]
      changed = true
      log.push(`${post.slug.current}: anchor "Digital billboards in Dubai" -> "Billboard and outdoor advertising in Dubai"`)
    } else log.push(`${post.slug.current}: sentence not found (already changed?)`)
  }
  if (post.slug.current === 'crypto-brands-ooh-advertising' && !JSON.stringify(content).includes(DUBAI_URL))
    if ((changed = linkWord(content, 'TOKEN2049 in Dubai', 'Dubai', DUBAI_URL))) log.push(`${post.slug.current}: "Dubai" -> Dubai page`)
  if (post.slug.current === 'high-intent-dooh-environments-media-planner-guide' && !JSON.stringify(content).includes(DUBAI_URL))
    if ((changed = linkWord(content, 'New York, and Dubai', 'Dubai', DUBAI_URL))) log.push(`${post.slug.current}: "Dubai" -> Dubai page`)
  if (changed) tx.patch(post._id, { set: { content } })
}

console.log(log.join('\n'))
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
