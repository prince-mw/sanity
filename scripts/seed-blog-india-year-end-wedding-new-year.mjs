// Creates a DRAFT blog post (11 Dec 2026) by Sukriti Taneja, publish after Dg checks it:
//   "From Wedding Bells to New Year Sales: India's Biggest Advertising Opportunity"
//   -> /blog/india-year-end-advertising-wedding-christmas-new-year
// Source: Google Doc "End-of-year Advertising | India" (tab t.0; Keywords tab: primary "Year-end advertising in India").
// Copy verbatim except: "window.." -> "window."; FICCI-EY intro notes it is a different estimate (the FE paragraph's
// ₹5,200–5,400 crore total differs from FICCI-EY's ₹6,690 crore) — Dg option A. FE source link to be added when
// Sukriti sends it (set FE_URL below). End: one button, Explore OOH in India (Dg).
// Verified 11 Dec 2026: EY press release (OOH +13%, DOOH 18% vs 7% in 2023); Indian Printer & Publisher / e4m
// (₹6,690 cr = INR 66.9bn, DOOH 25% by 2028); afaqs (transit +22%); e4m 158581 (70–80% prime inventory booked).
// Usage: node scripts/seed-blog-india-year-end-wedding-new-year.mjs <path to featured .webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '9c537fd9-4553-478a-b8cb-2cce46c501b8' // Sukriti Taneja
const CATS = ['dsdzDBKQU3TOwM9o6lSaDe', 'dsdzDBKQU3TOwM9o6lSZyU', 'dsdzDBKQU3TOwM9o6lSZUA'] // OOH Planning, OOH Insights and Trends, DOOH
const SITE = 'https://www.movingwalls.com'
const FE_URL = '' // Financial Express article — pending from Sukriti
const E4M = 'https://www.exchange4media.com/festive-season-news/festive-ooh-digital-first-brands-fuel-demand-up-to-80-of-prime-ooh-already-booked-158581.html'
const EY = 'https://www.ey.com/en_in/newsroom/2026/03/india-s-media-and-entertainment-sector-grew-9-percent-to-inr-2-point-78-trillion-in-2025-driven-by-digital-and-live-experiences-ficci-ey-report'
const k = () => Math.random().toString(36).slice(2, 14)

// [text](url) -> link span; **text** -> bold span. Never put a link inside ** (it would render as raw text).
const spans = (text) => {
  const markDefs = []
  const children = []
  for (const part of text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).filter(Boolean)) {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (link) {
      const key = k()
      markDefs.push({ _key: key, _type: 'link', href: link[2] })
      children.push({ _key: k(), _type: 'span', marks: [key], text: link[1] })
    } else if (bold) children.push({ _key: k(), _type: 'span', marks: ['strong'], text: bold[1] })
    else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text, extra = {}) => ({ _key: k(), _type: 'block', style, ...extra, ...spans(text) })
const build = (items) => items.flatMap(([type, ...a]) => {
  if (type === 'p') return [block('normal', a[0])]
  if (type === 'h2') return [block('h2', a[0])]
  if (type === 'ul') return a[0].map((t) => block('normal', t, { listItem: 'bullet', level: 1 }))
  if (type === 'table') return [{ _key: k(), _type: 'tableBlock', design: 'modern', striped: true, bordered: true, headers: a[0], rows: a[1].map((cells) => ({ _key: k(), _type: 'tableRow', cells })) }]
  if (type === 'cta') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left' }]
  throw new Error('Unknown item ' + type)
})

const FE_TEXT = 'industry estimates reported by The Financial Express'
const P = {
  slug: 'india-year-end-advertising-wedding-christmas-new-year',
  title: "From Wedding Bells to New Year Sales: India's Biggest Advertising Opportunity",
  alt: 'Large DOOH screen showing a gold bridal necklace with Christmas decorations above a Mumbai shopping street at dusk, with the CST building behind',
  seo: [
    'Year-End Advertising in India: Weddings, Christmas & New Year',
    'Weddings, Christmas and New Year compete for the same prime sites. Plan OOH and DOOH advertising in India around audiences, not just occasions.',
  ],
  content: [
    ['p', `[India's year-end advertising season](${SITE}/locations/india) brings three major consumer occasions into focus: wedding season, Christmas and New Year. Together, they create a concentrated window of shopping, travel, celebrations and increased brand activity, giving advertisers an opportunity to reach consumers across some of the year's most commercially active moments.`],
    ['p', 'But each occasion brings a different audience, purchase motivation and advertising opportunity. Brands competing for attention need to think beyond festive offers and digital campaigns to consider where consumers are spending their time and how they can reach them in the physical world.'],
    ['p', 'This is where Out-of-Home (OOH) and digital Out-of-Home (DOOH) advertising can play a significant role.'],

    ['h2', 'Three occasions. One competitive advertising window.'],
    ['p', 'Wedding season, Christmas and New Year bring different consumer spending patterns, but they converge on one thing: increased competition for consumer attention.'],
    ['p', 'Wedding-related spending creates opportunities across jewellery, fashion, automobiles, hospitality and travel. Christmas drives activity across retail, food and beverage, entertainment and tourism, while New Year brings a sharper focus on travel, dining, events and seasonal promotions.'],
    ['p', `The scale of seasonal advertising reflects this competition. According to ${FE_URL ? `[${FE_TEXT}](${FE_URL})` : FE_TEXT}, festive OOH expenditure in India reached approximately ₹2,000 crore in 2025, accounting for nearly 40% of annual OOH revenue. Overall OOH spending was estimated at ₹5,200–5,400 crore for the year.`],
    ['p', 'For advertisers, the challenge is not simply to be present during these occasions. It is to secure relevant media environments, reach the audiences that matter and allocate budgets effectively across a compressed period of heightened demand.'],

    ['h2', 'The real competition is for the right locations'],
    ['p', 'When several major occasions overlap, advertisers are not simply competing against brands within their own categories. They are competing for the same premium advertising environments.'],
    ['p', 'This is particularly relevant in OOH, where the most desirable locations cannot be replicated or expanded instantly.'],
    ['p', `[Exchange4Media's September 2026 industry coverage](${E4M}) cited estimates that 70–80% of prime festive OOH inventory had already been booked or committed in key markets. This is an industry estimate for selected markets, not a nationwide inventory occupancy figure, but it illustrates the pressure on premium placements during high-demand periods.`],
    ['p', 'The implication is straightforward: waiting until a campaign is ready to launch can limit media choices.'],
    ['p', 'However, choosing the busiest location is not necessarily the best response. A jewellery brand, an e-commerce platform and a travel company may all have different reasons to invest in outdoor media during the same period.'],
    ['p', 'Advertisers need to evaluate locations against their intended audiences, geographical priorities and campaign objectives, rather than treating traffic volume as the only measure of value.'],

    ['h2', 'Beyond digital clutter: Extending reach through OOH and DOOH'],
    ['p', 'Digital marketing gives brands access to large audiences, but reported reach does not always translate into incremental reach or effective audience coverage.'],
    ['p', 'During high-spend seasonal periods, consumers encounter competing messages across social media, search, video and display platforms. Audience overlap, repeated impressions and fragmented attention can result in brands spending more to reach audiences they may already have reached, while missing others.'],
    ['p', 'This raises an important question for advertisers: how can campaigns extend reach rather than simply increase frequency across existing digital audiences?'],
    ['p', 'OOH and DOOH offer an opportunity to address this challenge by bringing campaigns into the physical environments where consumers shop, commute, travel and spend time. They allow brands to complement digital campaigns with additional real-world touchpoints, potentially reaching audiences beyond those already exposed online.'],
    ['p', 'DOOH adds flexibility through location- and time-sensitive creative. Brands can adapt messaging to different audiences, environments and occasions throughout the season, subject to media network capabilities.'],
    ['p', 'The objective is not to replace digital marketing, but to build a more effective media mix that considers audience overlap, geographical coverage, frequency and incremental reach across channels.'],
    ['p', 'For example:'],
    ['ul', [
      'A jewellery brand could build visibility around shopping districts during wedding season.',
      'An electronics retailer could promote seasonal offers across commercial and retail catchments.',
      'A travel company could target relevant airport and transit environments around Christmas and New Year.',
      'A hospitality or entertainment brand could adapt messaging around New Year events and destinations.',
    ]],
    ['p', 'The value lies in selecting the right combination of static OOH, DOOH and transit media for the campaign, rather than assuming that one format will serve every objective.'],
    ['p', "The wider shift towards digitally enabled and audience-informed outdoor advertising is also reflected in India's market data."],
    ['p', `According to the [FICCI-EY Media and Entertainment Report 2026](${EY}), which measures the market differently from the estimate above:`],
    ['table', ['Indicator', 'Reported figure'], [
      ['Indian OOH revenue in 2025', 'Approximately ₹6,690 crore'],
      ['OOH market growth in 2025', '13%'],
      ['DOOH share of OOH revenue in 2025', '18%'],
      ['DOOH share in 2023', '7%'],
      ['Transit advertising growth in 2025', '22%'],
    ]],
    ['p', "The report projects DOOH's share of OOH revenue to reach 25% by 2028."],
    ['p', 'These figures point to a market in which digital formats and transit environments are becoming increasingly important parts of the outdoor advertising landscape.'],

    ['h2', 'Plan around audiences, not just occasions'],
    ['p', 'Knowing when consumers are shopping, travelling or celebrating is only one part of seasonal media planning. Advertisers also need to understand where their intended audiences are likely to be.'],
    ['p', 'A wedding-season campaign targeting premium jewellery buyers may require a very different location strategy from a New Year campaign promoting travel or entertainment.'],
    ['p', "Similarly, a national festive campaign may need different media allocations across cities depending on the brand's target markets and audience priorities."],
    ['p', 'This is where audience and location intelligence can make a difference.'],
    ['p', 'Rather than beginning with available advertising sites, advertisers can start by identifying their target audiences, understanding relevant geographical catchments and evaluating media opportunities against campaign objectives.'],
    ['p', `As explored in our article on [India's digital audience and what audience scale actually means for advertising reach](${SITE}/blog/india-digital-audience-advertising-reach), reaching a large audience is not necessarily the same as reaching the right audience.`],
    ['p', 'That distinction applies equally to outdoor media. High traffic does not automatically mean high audience relevance.'],
    ['p', 'For year-end campaigns, a more informed approach to planning can help advertisers make better decisions about:'],
    ['ul', [
      'Which cities and neighbourhoods deserve priority.',
      'Which locations align with their target audience.',
      'Whether static OOH, DOOH or transit media is more appropriate.',
      'How to distribute budgets across multiple seasonal occasions.',
      'How campaign delivery and effectiveness will be evaluated.',
    ]],

    ['h2', "Make the most of India's busiest advertising season"],
    ['p', 'Wedding season, Christmas and New Year offer brands multiple opportunities to connect with consumers, but they also create a more competitive advertising environment.'],
    ['p', 'The brands that plan effectively will look beyond the calendar of seasonal promotions. They will consider the audiences they want to reach, the environments those audiences move through, and the media formats that best support their objectives.'],
    ['p', "With India's OOH market growing and DOOH becoming an increasingly significant part of the media mix, outdoor advertising offers brands an opportunity to extend their presence beyond digital channels and into the physical world."],
    ['p', `At Moving Walls, we bring audience discovery, location intelligence, media planning, activation, and measurement together through a connected media platform. [MW Science](${SITE}/mw-science) helps advertisers explore audience and location intelligence, while [MW Planner](${SITE}/mw-planner) supports OOH media planning and inventory evaluation.`],
    ['p', "This year-end, don't just plan around the occasions. Plan around the audiences, places, and moments that make them matter."],
    ['cta', 'Explore OOH in India', '/locations/india'],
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
console.log(`Draft created: /blog/${P.slug} (SEO ${t}px/${d}px)${FE_URL ? '' : ' — FE link still pending'}`)
