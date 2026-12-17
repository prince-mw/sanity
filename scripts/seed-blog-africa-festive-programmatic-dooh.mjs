// Creates a DRAFT blog post (1 Dec 2026) by Savita Saravanan, publish after Dg checks it:
//   "Africa's Festive Season Is Already Moving: How Programmatic DOOH Helps Brands Reach December Audiences"
//   -> /blog/africa-festive-season-programmatic-dooh
// Source: Google Doc "Africa Market Article". Copy verbatim except: "creatives that changes" -> "creative that changes",
// "helped to enable with local partners" -> "helped to enable" (Dg OK), two empty doc headings dropped.
// Stats verified 1 Dec 2026: BusinessDay/Cowrywise (N396.54bn, 55 days, 55% diaspora), IOL/NAD (+20% Nov->Dec footfall),
// The Media Online/WOO ($1.339bn, 7%, 75.7% PMP), own CNY blog + case study, own Straat case study.
// End: two buttons in one row (Explore OOH in Africa / Talk to Our Team).
// Usage: node scripts/seed-blog-africa-festive-programmatic-dooh.mjs <path to africa-festive-season-programmatic-dooh.webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '75d0243f-b49f-41d5-ad57-3aa2434a02c3' // Savita Saravanan
const CATS = ['777c84d8-de0a-48fa-818f-bb21cc35c844', 'dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe'] // Programmatic, DOOH, OOH Planning
const SITE = 'https://www.movingwalls.com'
const k = () => Math.random().toString(36).slice(2, 14)

// [text](url) -> link span (never bold, so the link colour shows); **text** -> bold span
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
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'africa-festive-season-programmatic-dooh',
  title: "Africa's Festive Season Is Already Moving: How Programmatic DOOH Helps Brands Reach December Audiences",
  alt: "Busy African street market with programmatic DOOH messages for malls, airports and New Year's Eve across Lagos, Accra, Johannesburg and Nairobi",
  seo: [
    "Africa's Festive Season: Programmatic DOOH for December",
    'December crowds in Lagos, Accra, Johannesburg and Nairobi are on the move. See how programmatic DOOH helps brands follow them across markets.',
  ],
  content: [
    ['p', `December is the busiest time of the year across much of Africa, and that also makes it the most cluttered. Offices close, families travel to be together, the diaspora flies home, and cities from [Lagos](${SITE}/locations/nigeria/lagos) and [Accra](${SITE}/locations/ghana) to [Johannesburg](${SITE}/locations/south-africa) and [Nairobi](${SITE}/locations/kenya/nairobi) fill with shoppers, concert crowds and people on the road. Every brand wants that attention, so billboards, radio, social feeds and shopfronts fill up with festive campaigns aimed at the same people at the same time.`],
    ['p', "With that much noise, being present isn't enough. A static billboard booked months in advance shows the same message on the same site from the first week of December to the last, while the audience it was meant for moves from offices to airports, malls and holiday towns. Most of those messages blur together, and very few are remembered."],
    ['p', `Programmatic digital out-of-home, or programmatic DOOH, gives brands a way to stand out from the clutter. It doesn't compete on volume. Instead, it lets a campaign appear at the moments and places that matter most, with creative that changes by time of day, location or live conditions so the message fits the person looking at it. A shopper passing a mall screen on a Saturday afternoon and a traveller at the airport on Christmas Eve can see different messages from the same campaign. Across several countries, all of it can be planned and bought through [one platform](${SITE}/mw-activate) instead of separate media owners and rate cards in each market. Here is why December is so crowded, where the market stands, and how to plan a festive campaign that gets noticed.`],

    ['h2', 'Why December Is Different'],
    ['p', 'The scale is easiest to see in Lagos, where "Detty December" has grown from a run of concerts and parties into an economic event in its own right. Consumer spending during the 2025 season [reached about N396.5 billion](https://businessday.ng/business-economy/article/us-uk-top-lagos-detty-december-arrivals-as-diaspora-spending-hits-n396bn/) over 55 days, according to a report researched by MO Africa Co. and published with Cowrywise, with diaspora visitors accounting for 55% of it. Accra sees a similar influx, and Ghana has built its "December in GH" programme around it.'],
    ['p', 'The pattern holds further south. In South Africa, one owner of township and secondary-city malls reported that [footfall rose by 20% from November to December 2025](https://iol.co.za/business/property/2026-03-04-record-growth-in-festive-trading-for-south-africas-township-and-secondary-city-malls/).'],
    ['p', '**The audience does not just grow in December. It moves.** People who spend eleven months on the same commuter route are suddenly in malls, airports, bus terminals and entertainment districts, often in a different city or country. A plan built on ordinary weekday patterns will miss many of them.'],

    ['h2', 'Where Programmatic DOOH in Africa Stands Today'],
    ['p', "It helps to start with an honest picture. The World Out of Home Organization's first [Global pDOOH Expenditure Study](https://themediaonline.co.za/2026/09/global-programmatic-dooh-market-reaches-1-339bn-with-emea-leading-adoption/) put global programmatic DOOH revenue at $1.339 billion in 2025, about 7% of all DOOH ad spend. Within Africa, that revenue is heavily concentrated in South Africa."],
    ['p', 'So the market is early, and it is uneven. A campaign in Johannesburg can lean on mature programmatic supply today, while other markets may combine programmatically enabled screens with inventory that is still booked directly.'],
    ['p', `The foundations are being laid quickly, though. Nigeria now has an OOH audience measurement currency, which Moving Walls [helped to enable](${SITE}/blog/how-data-and-automation-are-transforming-ooh-media-across-africa), and media owners in markets such as Ghana are consolidating to build scale.`],

    ['h2', 'What Programmatic Actually Changes for a Buyer'],
    ['p', 'The word sounds more technical than it is. Think of ordering a ride on an app instead of phoning taxi companies one at a time: you see what is available, on what terms, and you book it. Programmatic DOOH does the same for digital screens, replacing chains of emails, spreadsheets and phone calls with one connected platform.'],
    ['p', 'In a region of many markets and many media owners, that matters in three ways:'],
    ['ul', [
      '**One plan across several markets.** Screens from different media owners in different countries can be compared and selected in one place.',
      '**Flexibility on timing.** Campaigns can be bought for the hours, days and locations that matter, and adjusted while they are live.',
      '**Proof of what ran.** Delivery is logged screen by screen, and where audience measurement is in place you can see estimated impressions alongside it.',
    ]],

    ['h2', 'Programmatic Does Not Mean an Open Auction'],
    ['p', 'A common concern is that programmatic means handing a brand over to an anonymous auction. The data suggests otherwise. According to the same WOO study, 75.7% of global programmatic DOOH spend in 2025 went through private marketplace deals, where a buyer and a media owner agree terms for specific inventory and use technology to execute them.'],
    ['p', 'That model fits Africa well, because relationships with local media owners still matter and many campaigns will continue to be booked directly. **Programmatic does not replace any of this.** It is a faster and more measurable route to the same screens.'],

    ['h2', 'What It Looks Like in Practice'],
    ['p', 'Two recent examples show what is already possible.'],
    ['p', `The first was itself built around a seasonal moment. For Chinese New Year 2026, a single creative promoting the CCTV Spring Festival Gala [went live on 567 digital screens across 10 African markets](${SITE}/blog/pan-african-dooh-campaign-567-screens-10-markets), including South Africa, Nigeria, Ghana, Uganda and Tanzania, within a single day. Networks belonging to several media owners were connected through one platform, and the campaign delivered an [estimated 37.8 million impressions](${SITE}/case-studies/chinese-new-year-dooh-campaign-africa).`],
    ['p', `The second is about format. In South Africa, minibus taxis carry around 19 million passengers a day, and [Straat Africa](${SITE}/case-studies/straat-africa-in-taxi-ooh-network) has built an in-taxi screen network to reach them. After centralising screen management across more than 100 taxis and opening the network to measurement and programmatic buying, it reports more than 3 million monthly impressions, about 70% of them during prime commuting hours. Programmatic DOOH in Africa is not limited to roadside billboards.`],

    ['h2', 'Planning a Festive Campaign: Follow the Audience'],
    ['p', 'The most common mistake is to take a plan that works in March and simply run it in December. Start instead with where your audience will actually be, and then ask which screens in those places can be bought.'],
    ['ul', [
      '**Where will your audience be, and when?** The weeks before Christmas belong to malls and retail districts, the days around it to airports, bus terminals and highways, and the stretch to New Year to entertainment and leisure areas. Programmatic buying lets you shift weight between them as the season unfolds.',
      "**Which moments matter for your category?** A retailer may want the final shopping weekend, a drinks brand the nights around New Year's Eve, and a bank the first weeks of January. Buying by day and by hour means you pay for those moments and not the quiet days in between.",
      '**Is your creative ready?** Formats and slot lengths vary between media owners. In the Chinese New Year campaign, a 30-second film was cut to 15 seconds and resized for several screen resolutions.',
      '**What will you count as success?** Decide at the start whether you are measuring delivery, reach or a business outcome, because that determines what data you collect.',
    ]],
    ['p', 'If your December plan is not finished yet, there is still room to act. Programmatic campaigns need far less lead time than a traditional booking.'],

    ['h2', 'Planning a Festive DOOH Campaign in Africa?'],
    ['p', `Moving Walls connects media owner networks across [African markets](${SITE}/locations/africa) to brands and agencies around the world, with the tools to plan, activate and measure campaigns in one place. Talk to our team about where your audience will be this December.`],
    ['cta2', 'Explore OOH in Africa', '/locations/africa', 'Talk to Our Team', '/contact'],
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
