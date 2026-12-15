// Creates the "Moving Walls Integrates with DOOHMAIN" news item as a DRAFT (pressRelease).
// Source: Google Doc "MW x DOOHMAIN Integration Press Release - Website Version".
// Run: node --env-file=.env.local scripts/create-doohmain-news.mjs
import { createClient } from '@sanity/client'
import { createReadStream } from 'node:fs'
import { randomUUID } from 'node:crypto'

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

const IMAGE = 'C:/Users/admin/Desktop/Moving Walls Integrates with DOOHMAIN.jpg'
const SLUG = 'doohmain-integration-programmatic-dooh-latam'

let k = 0
const key = () => `dm${(++k).toString(36).padStart(4, '0')}`

// Text parts: string = plain, {t, b} bold, {t, i} italic, {t, href} link
function block(parts, style = 'normal', listItem) {
  const markDefs = []
  const children = (Array.isArray(parts) ? parts : [parts]).map((p) => {
    if (typeof p === 'string') return { _type: 'span', _key: key(), text: p, marks: [] }
    const marks = []
    if (p.b) marks.push('strong')
    if (p.i) marks.push('em')
    if (p.href) {
      const mk = key()
      markDefs.push({ _type: 'link', _key: mk, href: p.href, blank: false })
      marks.push(mk)
    }
    return { _type: 'span', _key: key(), text: p.t, marks }
  })
  const b = { _type: 'block', _key: key(), style, markDefs, children }
  if (listItem) Object.assign(b, { listItem, level: 1 })
  return b
}
const h2 = (t) => block(t, 'h2')
const bullet = (lead, rest) => block([{ t: lead, b: true }, rest], 'normal', 'bullet')

const content = [
  block({
    t: "A strategic technology integration connecting DOOHMAIN's CMS with Moving Walls' LMX SSP, unlocking new programmatic opportunities for media owners, agencies, and brands across Latin America.",
    i: true,
  }),
  h2('Executive Summary'),
  bullet('Regional Expansion:', ' Unlocks programmatic access to Digital Out-of-Home (DOOH) inventory across Latin American markets, including Mexico, Peru, and Colombia.'),
  bullet('Integrated Technology Stack:', " Direct connection between DOOHMAIN's CMS and Moving Walls' LMX Supply-Side Platform (SSP) linked to Moving Audiences MAX demand technology."),
  bullet('Frictionless Activation:', ' Streamlines ad inventory connections for media owners while widening access to premium digital environments for buyers.'),

  h2('Connecting Supply and Demand Across Regional Markets'),
  block([
    'Global connected media and programmatic Out-of-Home technology leader Moving Walls has integrated its ',
    { t: 'LMX Supply-Side Platform (SSP)', href: '/mw-activate' },
    ' with the DOOHMAIN Content Management System (CMS). This initiative strengthens access to programmatic Digital Out-of-Home (DOOH) ad space across ',
    { t: 'Latin America', href: '/locations/americas' },
    ' and regional markets.',
  ]),
  block([
    'Through this integration, ',
    { t: 'media owners', href: '/media-owners' },
    ' utilizing DOOHMAIN can make their screen inventory available for programmatic buying within Moving Walls’ broader connected network. By linking DOOHMAIN’s CMS directly to Moving Walls’ LMX SSP, media owners can seamlessly capture programmatic ad spending routed through Moving Audiences MAX, Moving Walls\' demand-side technology.',
  ]),
  block('For Moving Walls, the partnership provides direct connectivity to a substantial volume of premium LATAM inventory, further enriching the supply options available across its global media ecosystem.'),

  h2('Reducing Friction in the Programmatic DOOH Supply Chain'),
  {
    _type: 'tableBlock',
    _key: key(),
    headers: ['Strategic Objective', 'Platform Impact', 'Benefit to Stakeholders'],
    rows: [
      ['Supply-Chain Integration', 'Links DOOHMAIN CMS directly with LMX SSP', 'Minimizes friction and reduces fragmentation in programmatic transactions'],
      ['Market Accessibility', 'Opens demand channels for publishers in Mexico, Peru, Colombia, etc.', 'Allows publishers to monetize screen inventory programmatically'],
      ['Demand-Side Reach', 'Integrates with Moving Audiences MAX demand platform', 'Connects agencies and brands to high-quality regional DOOH screens'],
    ].map((cells) => ({ _type: 'tableRow', _key: key(), cells })),
    design: 'modern',
    striped: true,
    bordered: true,
  },
  block('This integration represents a progressive step toward a more unified and accessible programmatic ecosystem. Bridging the gap between content management systems and supply-side ad tech simplifies transaction workflows for inventory owners and provides advertisers with expanded choices in digital environments.'),

  h2('Leadership Perspective'),
  block('"Programmatic DOOH continues to evolve rapidly, and integrations such as this are essential to building an ecosystem where quality inventory and demand can connect seamlessly," said Marco Munoz, head of supply LATAM at Moving Walls. "Our integration with DOOHMAIN expands the opportunities available to publishers across Latin America while giving brands and agencies access to more premium DOOH inventory through our connected technology ecosystem. We are excited about the role this alliance can play in accelerating the growth of programmatic DOOH across the region."'),

  h2('Scaling Channel Adoption Throughout Latin America'),
  block('DOOHMAIN remains committed to helping Out-of-Home media owners maximize the value and yield of their digital assets. Partnering with Moving Walls allows DOOHMAIN users to participate in new programmatic monetization models while contributing to a cohesive regional marketplace.'),
  block('As DOOH adoption accelerates across Latin America, seamless interoperability among CMS platforms, SSPs, DSPs, and media owners will remain essential to scaling the channel overall.'),
]

const existing = await client.fetch('*[_type=="pressRelease" && slug.current==$s][0]._id', { s: SLUG })
if (existing) {
  console.log('Already exists:', existing)
  process.exit(0)
}

const asset = await client.assets.upload('image', createReadStream(IMAGE), {
  filename: 'moving-walls-doohmain-integration.jpg',
})
const image = (alt) => ({ _type: 'image', asset: { _type: 'reference', _ref: asset._id }, ...(alt ? { alt } : {}) })

const doc = {
  _id: `drafts.${randomUUID()}`,
  _type: 'pressRelease',
  isPublished: true,
  status: 'published',
  title: 'Expanding Programmatic DOOH Across LATAM: Moving Walls Integrates with DOOHMAIN',
  slug: { _type: 'slug', current: SLUG },
  featuredImage: image(),
  publishedAt: new Date().toISOString(),
  category: 'partnership',
  content,
  seo: {
    _type: 'seo',
    metaTitle: 'DOOHMAIN x LMX SSP: Programmatic DOOH Across LATAM',
    metaDescription:
      "DOOHMAIN's CMS now links to the LMX SSP, bringing Moving Audiences MAX demand to DOOH media owners in Mexico, Peru and Colombia.",
    noIndex: false,
    enableKeywords: false,
    ogImage: image(),
  },
}

const res = await client.create(doc)
console.log('Draft created:', res._id, '| image', asset._id)
