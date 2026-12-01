// Creates a DRAFT blog post (1 Dec 2026) by Sukriti Taneja, publish after Dg checks it:
//   "Digital Advertising Has Become More Measurable. Has It Become More Accountable?"
//   -> /blog/digital-advertising-measurable-accountable
// Source: "Vtion content-to-sales funnel" Google Doc, tab "Article 2" only (no label, no LinkedIn teaser).
// Copy verbatim. The "{Research references: ...}" line became inline source links (MRC IVT standards,
// Google Ads "About invalid traffic"; verified 1 Dec 2026). FICCI-EY reference dropped: no claim uses it (Dg).
// Table kept as written, incl. the "Frequency inefficiency" row (Dg).
// Featured image: the doc's top image with the printed "Read the full article" button painted out, padded to 16:9 -> WebP.
// End: two buttons in one row (Explore URL to IRL / Explore OOH in India).
// Usage: node scripts/seed-blog-digital-advertising-accountable.mjs <path to digital-advertising-measurable-accountable.webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '9c537fd9-4553-478a-b8cb-2cce46c501b8' // Sukriti Taneja
const CATS = ['dsdzDBKQU3TOwM9o6lSZF0', '05fd385f-14a8-4108-98ab-cdfaa1669eb3', '4WosXPXvlMgq3tPqrVg9uT'] // Data Driven OOH, Measuring OOH Effectiveness, Thought Leadership
const SITE = 'https://www.movingwalls.com'
const MRC = 'https://mediaratingcouncil.org/standards-and-guidelines'
const GIVT = 'https://support.google.com/google-ads/answer/11182074'
const k = () => Math.random().toString(36).slice(2, 14)

const spans = (text) => {
  const markDefs = []
  const children = []
  for (const part of text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).filter(Boolean)) {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    const bold = part.match(/^\*\*(.+)\*\*$/)
    if (link) {
      const key = k()
      markDefs.push({ _key: key, _type: 'link', href: link[2] })
      children.push({ _key: k(), _type: 'span', marks: [key], text: link[1] })
    } else if (bold) children.push({ _key: k(), _type: 'span', marks: ['strong'], text: bold[1] })
    else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text) => ({ _key: k(), _type: 'block', style, ...spans(text) })
const build = (items) => items.flatMap(([type, ...a]) => {
  if (type === 'p') return [block('normal', a[0])]
  if (type === 'h2' || type === 'h3') return [block(type, a[0])]
  if (type === 'table') return [{ _key: k(), _type: 'tableBlock', design: 'modern', striped: true, bordered: true, headers: a[0], rows: a[1].map((cells) => ({ _key: k(), _type: 'tableRow', cells })) }]
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'digital-advertising-measurable-accountable',
  title: 'Digital Advertising Has Become More Measurable. Has It Become More Accountable?',
  alt: "Your campaign report says the numbers are up. But what's actually valid? A funnel from reported to validated performance: invalid traffic, low-quality engagement, attribution limitations and geographical delivery gaps.",
  seo: [
    "Digital Ad Metrics: Measurable Isn't the Same as Accountable",
    "Impressions, clicks and conversions don't prove impact. Learn to separate invalid traffic, weak engagement, attribution limits and delivery gaps.",
  ],
  content: [
    ['p', 'Digital advertising has one major advantage over many traditional media environments: the ability to measure activity at multiple stages of a campaign.'],
    ['p', 'Impressions, clicks, visits, leads and conversions can all be tracked.'],
    ['p', 'But the availability of measurement does not automatically establish the quality of what is being measured.'],
    ['p', 'For marketers, this distinction has financial implications.'],
    ['p', 'A campaign may report high click volumes without generating meaningful interest. Conversion events may be recorded without establishing whether they represent qualified demand. Impressions may be delivered without providing the exposure or audience quality anticipated by the advertiser.'],
    ['p', 'These are different measurement problems, but they share a common requirement: campaign performance needs to be evaluated beyond the headline dashboard.'],

    ['h2', 'First, distinguish between the different forms of leakage'],
    ['p', 'The term advertising leakage is often used broadly. In practice, marketers need to distinguish between several issues.'],
    ['h3', '1. Invalid traffic'],
    ['p', `The [Media Rating Council's measurement standards](${MRC}) distinguish between General Invalid Traffic (GIVT) and Sophisticated Invalid Traffic (SIVT).`],
    ['p', 'GIVT includes activity identifiable through routine filtration methods. SIVT requires more advanced analysis and corroborating evidence.'],
    ['p', `Google also identifies automated traffic, accidental clicks and fraudulent interactions among the [forms of invalid traffic it detects and filters](${GIVT}).`],
    ['p', 'This is an important distinction: invalid activity should not be treated as synonymous with every instance of poor campaign performance.'],
    ['h3', '2. Low-quality engagement'],
    ['p', 'A click is an interaction, not proof of purchase intent.'],
    ['p', 'A high click-through rate may look positive in a campaign report, but it needs to be evaluated alongside landing-page engagement, lead quality, conversion rates and business outcomes.'],
    ['h3', '3. Attribution limitations'],
    ['p', 'A recorded conversion does not automatically establish that advertising caused the conversion.'],
    ['p', 'A user may have interacted with multiple channels or already been likely to purchase.'],
    ['p', 'This is why attribution and incrementality answer different questions.'],
    ['p', `Attribution helps assign credit according to a chosen model. [Incrementality](${SITE}/blog/guide-to-dooh-measurement-and-incrementality) seeks to estimate the additional outcome generated by advertising compared with an appropriate counterfactual.`],
    ['h3', '4. Delivery inefficiencies'],
    ['p', 'A campaign can deliver valid impressions and still exhibit geographical or timing-related variations that deserve attention.'],
    ['p', `For example, [delivery may be concentrated in markets](${SITE}/blog/india-digital-audience-advertising-reach) that are not the advertiser's highest priorities, or certain dayparts may receive a different share of exposure than intended.`],
    ['p', `This is not necessarily fraud or invalid traffic. It is a [media allocation and planning](${SITE}/mw-planner) question.`],

    ['h2', 'Why the distinction matters commercially'],
    ['p', 'These issues should not be combined into one generic leakage percentage.'],
    ['p', 'Each requires a different response.'],
    ['table', ['Issue', 'What marketers should investigate'], [
      ['Invalid traffic', 'Traffic validation and filtration'],
      ['Low-quality engagement', 'Post-click behaviour and lead qualification'],
      ['Attribution limitations', 'Incrementality and conversion measurement'],
      ['Frequency inefficiency', 'Reach and frequency distribution'],
      ['Geographic underdelivery', 'Market-level campaign analysis'],
      ['Timing-related delivery gaps', 'Daypart-level performance'],
    ]],
    ['p', 'This separation is important because an intervention designed to address one problem may not solve another.'],
    ['p', 'Filtering invalid traffic, for instance, does not automatically improve the geographical distribution of a campaign.'],
    ['p', 'Likewise, activating additional media in a particular city does not correct invalid digital traffic.'],
    ['p', 'Good media governance begins with identifying the actual problem.'],

    ['h2', 'From campaign diagnosis to investment decisions'],
    ['p', 'The next step is to connect measurement with action.'],
    ['p', 'If independent verification identifies invalid traffic, advertisers should investigate the affected sources and apply appropriate controls.'],
    ['p', 'If campaign analysis reveals poor-quality engagement, the focus should shift towards audience targeting, creative relevance and landing-page performance.'],
    ['p', 'If geographical analysis identifies markets where additional audience exposure may be strategically valuable, marketers can evaluate whether other media channels should complement digital delivery.'],
    ['p', `This is where OOH and [pDOOH](${SITE}/blog/programmatic-dooh-explained) become relevant.`],
    ['p', `[Social campaign intelligence](${SITE}/blog/extend-social-media-campaigns-with-dooh) can help inform decisions about where and when complementary real-world media exposure may be worth evaluating.`],
    ['p', `Through [URL to IRL](${SITE}/url-to-irl), Moving Walls is exploring this connection between social campaign insights and OOH and pDOOH activation opportunities.`],
    ['p', 'The proposition addresses a complementary planning question: once campaign intelligence reveals an opportunity, how can that information help inform the wider media investment?'],
    ['p', 'It does not replace independent ad verification, fraud detection or incrementality measurement.'],

    ['h2', 'The accountability standard needs to evolve'],
    ['p', 'As advertising budgets become increasingly measurable, marketers need to be more precise about what their performance metrics actually establish.'],
    ['p', 'Impressions demonstrate delivery. Clicks demonstrate interactions. Conversions record defined outcomes.'],
    ['p', `But establishing [genuine advertising effectiveness](${SITE}/blog/you-cant-grow-what-you-cant-measure) requires further analysis.`],
    ['p', 'The industry does not need more performance dashboards. It needs greater confidence in the quality of the data behind them and a clearer connection between measurement and media investment decisions.'],
    ['cta2', 'Explore URL to IRL', '/url-to-irl', 'Explore OOH in India', '/locations/india'],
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
