// Creates a DRAFT blog post (7 Dec 2026) by Saibhavani, publish after Dg checks it:
//   "Bus and Billboard Advertising in Hong Kong: Plan Your Chinese New Year Campaign Now"
//   -> /blog/hong-kong-chinese-new-year-bus-billboard-advertising
// Source: Google Doc of the same name (tab t.abx7cdydu09r). Copy verbatim; doc H3 sections promoted to H2,
// FAQ turned into an accordionBlock (auto FAQPage schema), single CTA link -> two buttons (Dg OK). English only.
// Verified 7 Dec 2026: CNY 6 Feb 2027 (11 days earlier than 17 Feb 2026); info.gov.hk P2026040100317 —
// Jan+Feb 2026 total retail sales value +11.8% YoY.
// Usage: node scripts/seed-blog-hong-kong-cny-bus-billboard.mjs <path to featured .webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '32439772-fe0d-4116-94b7-a16ff6fc71bb' // Saibhavani
const CATS = ['dsdzDBKQU3TOwM9o6lSaDe', 'dsdzDBKQU3TOwM9o6lSZyU'] // OOH Planning, OOH Insights and Trends
const SITE = 'https://www.movingwalls.com'
const HK = `${SITE}/locations/hong-kong`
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
  if (type === 'faq') return [{ _key: k(), _type: 'accordionBlock', allowMultiple: false, items: a[0].map(([question, answer]) => ({ _key: k(), _type: 'accordionItem', question, answer })) }]
  if (type === 'cta') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left' }]
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'hong-kong-chinese-new-year-bus-billboard-advertising',
  title: 'Bus and Billboard Advertising in Hong Kong: Plan Your Chinese New Year Campaign Now',
  alt: 'Illustration of a red Hong Kong bus with a "Plan your CNY Campaign" ad, red lanterns and a city skyline',
  seo: [
    'Hong Kong Bus & Billboard Advertising for Chinese New Year',
    'CNY 2027 falls on 6 February, so the shopping rush starts in January. Plan bus and billboard advertising in Hong Kong with this agency timeline.',
  ],
  content: [
    ['p', `Your clients' CNY briefs are landing now, and this year the clock runs faster. Chinese New Year falls on **6 February 2027**, eleven days earlier than in 2026, so much of the pre-festival shopping rush is likely to fall in January. The agencies that [plan early](${SITE}/blog/how-hong-kong-agencies-strengthen-11-11-campaigns-with-dooh) get the widest choice of formats and locations.`],
    ['p', `Here's how to plan bus and billboard advertising in [Hong Kong](${HK}) so your clients are on the street when the spending starts, not a week behind it.`],

    ['h2', 'Why CNY is worth planning properly'],
    ['p', 'CNY is the one season when Hong Kong shoppers spend heavily and publicly. In 2026, [combined January and February retail sales rose 11.8% year on year](https://www.info.gov.hk/gia/general/202604/01/P2026040100317.htm).'],
    ['p', "With CNY on 6 February, a plan built around mid-February timing could arrive late. The window you're booking for opens in January."],

    ['h2', 'Why outdoor suits CNY shopping'],
    ['p', 'CNY buying is concentrated and often last-minute. People pick up gifts, food and red packets in the weeks before the holiday, and much of that decision-making happens on the move.'],
    ['ul', [
      "**It can't be skipped.** A bus or billboard can't be scrolled past or blocked.",
      '**It builds frequency.** The same commuters see your message repeatedly across the season.',
      '**It sits close to the purchase.** Placements near shopping areas reach people just before they buy.',
    ]],

    ['h2', 'Bus advertising vs. billboard advertising in Hong Kong'],
    ['table', ['Campaign goal', 'Best fit', 'Why'], [
      ['Reach across many districts', 'Bus advertising', 'Mobile exposure with high frequency'],
      ['A strong brand moment in a busy area', 'Billboard advertising', 'Fixed, high-impact presence at key locations'],
    ]],
    ['p', `A common approach is [buses](${HK}/bus-advertising) for reach and [billboards](${HK}/led-billboard-advertising) for impact in key shopping areas.`],

    ['h2', 'Your booking timeline for a 6 February CNY'],
    ['table', ['When', 'What to do'], [
      ['Now to mid-December', 'Lock the brief and budget, shortlist formats and locations, and ask for availability early.'],
      ['Mid-December', 'Submit creative for approval and confirm bookings.'],
      ['Late December to early January', 'Go live with festive messaging and start building frequency.'],
      ['Mid-January to 6 February', 'The peak. Concentrate budget and frequency here.'],
      ['After CNY', 'Measure results and carry the learnings into your next campaign.'],
    ]],

    ['h2', 'The agency checklist'],
    ['ul', [
      '**Creative:** prepare versions in Traditional Chinese and English.',
      '**Message:** lean on prosperity, reunion, gifting, and new beginnings.',
      '**Budget:** hold back a flexible share for the final two weeks.',
      `**Measurement:** decide [how you'll prove results](${SITE}/mw-measure) before you book.`,
      '**Approvals:** build in extra time. A delayed sign-off is the easiest way to miss the window.',
    ]],

    ['h2', 'FAQ'],
    ['faq', [
      ['When should agencies book outdoor advertising for Chinese New Year in Hong Kong?', 'As early as possible. With CNY on 6 February 2027, the planning window is open now, and early requests give you the widest choice of formats and locations.'],
      ['Is bus or billboard advertising better in Hong Kong?', 'It depends on the goal. Buses suit reach and frequency across districts, and billboards suit high-impact moments in busy areas. Many campaigns use both.'],
    ]],

    ['h2', 'Plan your CNY outdoor campaign with Moving Walls'],
    ['p', 'Moving Walls can help your team plan outdoor advertising in Hong Kong.'],
    ['cta', 'Explore OOH in Hong Kong', '/locations/hong-kong'], // Dg: one button only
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
