// Creates a DRAFT blog post (1 Dec 2026) by Sherlee, publish after Dg checks it:
//   "From Christmas Lights to New Year Celebrations: Capturing Japan's Festive Audience Through OOH and DOOH"
//   -> /blog/japan-christmas-new-year-ooh-dooh
// Source: Google Doc of the same name (single tab). Copy verbatim except "Through Moving Walls' MW Planner" ->
// "Through MW Planner" (Dg). JNTO Oshogatsu dates verified 1 Dec 2026 on japan.travel/en/guide/december/.
// End: two buttons in one row (Explore OOH in Japan / Explore MW Planner).
// Usage: node scripts/seed-blog-japan-christmas-new-year.mjs <path to japan-christmas-new-year-ooh-dooh.webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '777f6b27-d404-4ed9-b843-99dcf07d5d5f' // Sherlee
const CATS = ['dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe', 'dsdzDBKQU3TOwM9o6lSZyU'] // DOOH, OOH Planning, OOH Insights and Trends
const SITE = 'https://www.movingwalls.com'
const JNTO = 'https://www.japan.travel/en/guide/december/'
const k = () => Math.random().toString(36).slice(2, 14)

const spans = (text) => {
  const markDefs = []
  const children = []
  for (const part of text.split(/(\[[^\]]+\]\([^)]+\))/).filter(Boolean)) {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const key = k()
      markDefs.push({ _key: key, _type: 'link', href: link[2] })
      children.push({ _key: k(), _type: 'span', marks: [key], text: link[1] })
    } else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text) => ({ _key: k(), _type: 'block', style, ...spans(text) })
const build = (items) => items.flatMap(([type, ...a]) => {
  if (type === 'p') return [block('normal', a[0])]
  if (type === 'h2') return [block('h2', a[0])]
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'japan-christmas-new-year-ooh-dooh',
  title: "From Christmas Lights to New Year Celebrations: Capturing Japan's Festive Audience Through OOH and DOOH",
  alt: "Festive shopping street in Japan with Christmas illuminations and a large DOOH screen showing Holiday Season Offers",
  seo: [
    "Japan's Festive Season: Christmas & New Year OOH and DOOH",
    'From Christmas illuminations to Oshogatsu travel, see how brands can plan OOH and DOOH in Japan across shopping districts, stations and airports.',
  ],
  content: [
    ['p', `[Japan's festive season](${SITE}/locations/japan) brings together two very different celebrations. Christmas creates a lively atmosphere across major cities, with increased activity around shopping, dining, gift-giving and entertainment. As the year draws to a close, the focus gradually shifts towards New Year celebrations, bringing family traditions, travel and cultural experiences to the forefront.`],
    ['p', 'For advertisers, this transition creates more than a seasonal marketing opportunity. It offers an opportunity to connect with audiences across changing consumer behaviours, locations and occasions through strategically planned Digital Out-of-Home (DOOH) advertising.'],

    ['h2', 'Christmas: When Cities Become Festive Destinations'],
    ['p', 'Christmas in Japan has developed into a highly commercial and experience-driven occasion. Unlike markets where Christmas primarily revolves around religious or family traditions, celebrations in Japan are strongly associated with outings, dining experiences, seasonal shopping and illuminated city spaces.'],
    ['p', `From [Tokyo's Marunouchi and Roppongi districts](${SITE}/locations/japan/tokyo) to [Osaka's illuminated commercial areas](${SITE}/locations/japan/osaka), winter displays attract residents and visitors looking to experience the festive atmosphere. Shopping centres, department stores, restaurants and entertainment destinations become important touchpoints during this period.`],
    ['p', 'These environments create opportunities for brands to connect with consumers when they are already in a festive mindset. Digital screens in shopping districts, transport hubs and retail environments can help advertisers communicate seasonal promotions, gift collections, dining offers and limited-time experiences.'],
    ['p', 'The opportunity extends beyond traditional retail advertising. Hospitality, beauty, fashion, food and beverage, entertainment and travel brands can all use seasonal OOH placements to reach audiences during high-intent moments.'],

    ['h2', 'New Year: A Different Consumer Mindset'],
    ['p', 'While Christmas brings a commercial and entertainment-led atmosphere, New Year, or Oshogatsu, holds deeper cultural significance in Japan.'],
    ['p', 'The period is associated with family gatherings, returning to hometowns, visiting shrines and temples, enjoying traditional meals and participating in the first shopping activities of the year. Hatsumode, the first shrine or temple visit of the year, is among the defining traditions of this period.'],
    ['p', `According to the [Japan National Tourism Organization](${JNTO}), the Oshogatsu holiday period typically runs from December 29 to January 3, depending on the calendar. It is also [one of Japan's busiest travel periods](${SITE}/blog/japan-tourism-data-driven-ooh-strategy), with transportation networks and accommodation experiencing increased demand.`],
    ['p', 'This movement creates opportunities for advertisers to connect with audiences beyond conventional shopping locations. Railway stations, airports, transit networks, roadside digital screens and destination-based advertising environments can help brands maintain visibility as consumers move between cities and regions.'],
    ['p', 'Travel, hospitality, food and beverage, financial services and retail brands can align their messaging with the changing needs of consumers during this period.'],

    ['h2', 'The Seasonal Opportunity for OOH and DOOH'],
    ['p', 'The difference between Christmas and New Year highlights why seasonal advertising in Japan requires more than a single festive campaign.'],
    ['p', 'During Christmas, advertisers can focus on shopping districts, entertainment destinations, commercial complexes and illuminated urban spaces. As the New Year approaches, the focus can shift towards transport corridors, railway stations, airports, retail destinations and locations associated with travel and seasonal activities.'],
    ['p', 'DOOH adds flexibility to this approach. Advertisers can adapt creative messaging according to campaign dates, locations and audience contexts. Christmas promotions can transition into New Year offers, while creative themes can evolve from gifting and celebrations to travel, new beginnings and seasonal shopping.'],
    ['p', 'This flexibility also allows brands to plan campaigns around different stages of the festive period rather than relying on a single creative message throughout December and January.'],

    ['h2', 'Why Location and Audience Intelligence Matter'],
    ['p', 'Effective seasonal OOH planning begins with understanding where audiences are likely to be and what occasions bring them into those environments.'],
    ['p', 'For example, a fashion retailer may prioritise commercial districts and shopping centres during the Christmas shopping period. A travel brand may focus on railway stations and airports as year-end journeys increase. Meanwhile, hospitality brands can consider premium urban locations and destination-based placements to reach consumers planning seasonal experiences.'],
    ['p', 'Audience intelligence and location planning can help advertisers identify relevant media environments, understand proximity to key destinations and build campaigns around specific audience movements.'],
    ['p', `Through [MW Planner](${SITE}/mw-planner), advertisers can explore OOH media opportunities and use location and audience insights to support more informed campaign planning across markets.`],
    ['p', 'This becomes particularly relevant when brands need to coordinate campaigns across multiple cities, media environments and audience segments.'],

    ['h2', 'Measuring More Than Visibility'],
    ['p', 'Seasonal advertising should not be evaluated solely through impressions or screen visibility. Understanding whether campaigns influence consumer behaviour is equally important.'],
    ['p', `By connecting OOH exposure with mobility, [footfall and other relevant measurement signals](${SITE}/mw-measure), advertisers can better understand how campaigns contribute to visits to retail destinations, shopping centres, hospitality venues and other points of interest.`],
    ['p', `[Incrementality measurement](${SITE}/blog/guide-to-dooh-measurement-and-incrementality) can provide another layer of insight by helping assess whether exposed audiences demonstrate additional visits or actions compared with an appropriate control group.`],
    ['p', 'For brands investing in Christmas and New Year campaigns, this creates a stronger basis for understanding campaign effectiveness and improving future seasonal planning.'],

    ['h2', "Making the Most of Japan's Festive Season"],
    ['p', 'Christmas and New Year may fall within the same seasonal window, but they represent different audience motivations and advertising opportunities in Japan.'],
    ['p', 'The transition from illuminated shopping districts and festive experiences to family travel, traditional celebrations and New Year shopping creates multiple opportunities for brands to remain relevant throughout the season.'],
    ['p', 'For advertisers, the key is to understand these changing behaviours, identify the locations that matter and align creative messaging with the occasion.'],
    ['p', 'With intelligent location planning, flexible DOOH execution and meaningful measurement, OOH can become an effective part of a connected festive advertising strategy in Japan.'],
    ['cta2', 'Explore OOH in Japan', '/locations/japan', 'Explore MW Planner', '/mw-planner'],
  ],
}

const t = px(P.seo[0], 20), d = px(P.seo[1], 14)
if (t > 600 || d > 960) throw new Error(`SEO too wide: ${t}px/${d}px`)
if (await c.fetch('count(*[_type=="blogPost" && slug.current==$s && !(_id in path("drafts.**"))])', { s: P.slug })) throw new Error('Slug already published')
const asset = await c.assets.upload('image', fs.createReadStream(IMG), { filename: P.slug + '.webp' })
const featured = { _type: 'image', alt: P.alt, asset: { _type: 'reference', _ref: asset._id } }
await c.createOrReplace({
  _id: `drafts.blog-${P.slug}`,
  _type: 'blogPost',
  title: P.title,
  slug: { _type: 'slug', current: P.slug },
  language: 'en',
  isPublished: true,
  status: 'published',
  author: { _type: 'reference', _ref: AUTHOR },
  categories: CATS.map((ref) => ({ _key: k(), _type: 'reference', _ref: ref })),
  featuredImage: featured,
  publishedAt: new Date().toISOString(),
  content: build(P.content),
  seo: { _type: 'seo', metaTitle: P.seo[0], metaDescription: P.seo[1], enableKeywords: false, noIndex: false, ogImage: featured },
})
console.log(`Draft created: /blog/${P.slug} (SEO ${t}px/${d}px)`)
