// Creates 2 DRAFT blog posts by Sherlee (18 Nov 2026), publish after Dg checks them:
//  1. "Black Friday 2026: How Programmatic DOOH Can Help Brands Reach Holiday Shoppers" -> /blog/black-friday-2026-programmatic-dooh-holiday-shoppers
//  2. "Turning Dispersed Travel into Measurable Reach: A Data-Driven OOH Strategy"      -> /blog/japan-tourism-data-driven-ooh-strategy
// Source: Sherlee's two Google Docs. Copy is the docs' own; the image at the top of each doc is the featured image (WebP).
// Added: internal links, source links for the Black Friday stats (Adobe, NRF - verified 18 Nov 2026), end CTA buttons.
// The Japan doc's own source links are kept. Its bold closing line is an H3 and its "Explore..." link became the CTA button.
// SEO titles/descriptions measured in pixels (title <= 600px @20px Arial, description <= 960px @14px).
// Usage: node scripts/seed-blog-sherlee-bf-japan.mjs <folder with the two .webp files>
import fs from 'fs'
import path from 'path'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const DIR = process.argv[2]
if (!DIR) throw new Error('Pass the folder holding the .webp files')
const AUTHOR = '777f6b27-d404-4ed9-b843-99dcf07d5d5f' // Sherlee
const CAT = { dooh: 'dsdzDBKQU3TOwM9o6lSZUA', programmatic: '777c84d8-de0a-48fa-818f-bb21cc35c844', planning: 'dsdzDBKQU3TOwM9o6lSaDe', trends: 'dsdzDBKQU3TOwM9o6lSZyU', dataDriven: 'dsdzDBKQU3TOwM9o6lSZF0' }
const SITE = 'https://www.movingwalls.com'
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
      const inner = link[1].match(/^\*\*(.+)\*\*$/)
      children.push({ _key: k(), _type: 'span', marks: inner ? [key, 'strong'] : [key], text: inner ? inner[1] : link[1] })
    } else if (bold) children.push({ _key: k(), _type: 'span', marks: ['strong'], text: bold[1] })
    else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text, listItem) => ({ _key: k(), _type: 'block', style, ...(listItem ? { listItem, level: 1 } : {}), ...spans(text) })
const build = (items) => items.flatMap(([type, ...a]) => {
  if (type === 'p') return [block('normal', a[0])]
  if (type === 'h2' || type === 'h3') return [block(type, a[0])]
  if (type === 'ul') return a[0].map((t) => block('normal', t, 'bullet'))
  if (type === 'cta') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left' }]
  throw new Error('Unknown item ' + type)
})

const TRAVELVOICE = 'https://www.travelvoice.jp/english/spending-in-japan-by-international-visitors-amounted-to-2-2-trillion-yen-for-q3-of-2026-3-2-more-than-a-year-earlier'
const POSTS = [
  {
    slug: 'black-friday-2026-programmatic-dooh-holiday-shoppers',
    title: 'Black Friday 2026: How Programmatic DOOH Can Help Brands Reach Holiday Shoppers',
    categories: [CAT.dooh, CAT.programmatic, CAT.planning],
    image: ['black-friday-2026-programmatic-dooh.webp', 'Shopper with bags in front of a large Black Friday digital billboard on a city shopping street at dusk'],
    seo: [
      'Black Friday 2026: Programmatic DOOH for Holiday Shoppers',
      'Plan Black Friday 2026 with programmatic DOOH: reach US holiday shoppers near stores and malls, adapt creative by phase and measure store visits.',
    ],
    content: [
      ['h2', 'Reaching shoppers beyond the screen'],
      ['p', 'Black Friday is no longer just about what happens at the checkout. For many consumers, the shopping journey begins well before they enter a store. They browse products on their phones, compare prices, look for offers while commuting and visit shopping centres to see what is available. By the time they make a purchase, they may have encountered a brand across several different channels.'],
      ['p', 'For retailers, this creates a challenge: how do they stay visible throughout that journey, rather than relying on a single interaction?'],
      ['p', 'Digital out-of-home (DOOH) advertising offers one way to address this. From roadside billboards and transit networks to digital displays in shopping centres, DOOH places brand messages within the physical environments where people move, meet and shop. During the holiday season, these locations can help retailers connect with audiences as shopping activity builds.'],
      ['p', 'The opportunity is significant. [Adobe forecasts](https://news.adobe.com/news/2026/09/adobe-us-holiday-shopping-season-to-hit-record) that US online spending on Black Friday 2026 will reach **$12.9 billion**, a 9.2% increase from the previous year. Yet online sales are only one part of the picture. [The National Retail Federation reported](https://nrf.com/media-center/press-releases/thanksgiving-holiday-weekend-draws-a-record-203-million-shoppers) that 202.9 million consumers shopped during the five-day Thanksgiving weekend in 2025, including 129.5 million in-store shoppers.'],
      ['p', `For advertisers, the takeaway is clear: the holiday shopping journey extends across both physical and digital environments. A well-planned [Black Friday marketing strategy](${SITE}/blog/11-11-black-friday-overseas-ooh-campaigns) needs to account for both.`],

      ['h2', 'Bringing advertising closer to the shopping journey'],
      ['p', `One of DOOH's strengths is its ability to connect campaigns with the places audiences visit. A retailer promoting seasonal offers, for example, could use [screens near shopping malls, commercial districts, transit stations or stores](${SITE}/blog/boost-footfall-in-your-retail-business-with-programmatic-dooh) to build awareness among people already moving through those areas.`],
      ['p', 'This makes location an important part of campaign planning. Rather than simply increasing screen coverage, advertisers can consider which environments are most relevant to their audience and campaign objectives.'],
      ['p', `With [**MW Planner**](${SITE}/mw-planner), Moving Walls helps advertisers use audience intelligence and location insights to identify relevant media environments and plan campaigns accordingly. A retailer could use these insights to prioritise areas around its stores, reach commuters travelling through key commercial zones or build visibility in shopping destinations across multiple cities.`],
      ['p', 'The objective is to make media placement more purposeful: reaching audiences in locations that have a meaningful connection to the campaign.'],

      ['h2', 'Making campaign messages more relevant'],
      ['p', 'Black Friday promotions rarely remain the same throughout the shopping period. Retailers may introduce early-bird offers, highlight selected product categories on the day itself and extend promotions through the weekend and Cyber Monday.'],
      ['p', `This creates an opportunity for more [responsive DOOH creative](${SITE}/blog/contextual-dooh-europe-dynamic-creative). Instead of displaying the same message throughout the campaign, brands can adapt their communication to different locations, timings and promotional phases.`],
      ['p', `Moving Walls' [**MW Influence**](${SITE}/mw-influence) supports AI-driven ad serving, while campaign activation through its programmatic ecosystem can help advertisers coordinate media delivery. Where relevant data feeds and integrations are available, creative can also respond to conditions such as time of day, location or promotional schedules.`],
      ['p', 'For instance, a retailer could build awareness of upcoming offers in early November, highlight store-specific promotions during Thanksgiving week and switch to last-minute deals on Black Friday. The message evolves with the campaign, giving audiences a more timely reason to engage.'],

      ['h2', 'Connecting the physical and digital experience'],
      ['p', 'A shopper might notice a promotion on a digital billboard while travelling to a mall, then search for the product on their phone later that day. These interactions are part of the same shopping journey, even though they happen across different media channels.'],
      ['p', "This is where connecting DOOH with mobile advertising becomes valuable. Moving Walls' **Moving Audiences®** technology supports audience and mobility intelligence, including the identification of verified DOOH-exposed audiences for subsequent mobile activation, subject to data availability and applicable privacy requirements."],
      ['p', `Through [sequenced OOH and mobile activity](${SITE}/blog/connecting-the-world-of-online-to-offline), advertisers can extend campaign communication beyond the initial screen exposure. A brand could first build visibility in relevant physical locations and then use mobile advertising to continue engaging eligible exposed audiences.`],
      ['p', 'This approach helps bring together channels that are often planned separately. It also gives retailers more opportunities to maintain communication with consumers as they move between physical and online shopping environments.'],

      ['h2', 'Looking beyond impressions'],
      ['p', 'For brands investing heavily in Black Friday advertising, visibility is important, but understanding campaign outcomes matters just as much. Advertisers need to evaluate whether their media activity reached the intended audiences and whether it contributed to the campaign objectives.'],
      ['p', `Moving Walls supports this through its measurement capabilities. **Moving Audiences®** provides audience measurement and mobility intelligence, while [MW Science](${SITE}/mw-science) supports campaign evaluation through measurement solutions and [Brand Lift Studies](${SITE}/blog/understanding-brand-lift-results-mw-measure). Depending on the campaign setup and available data, advertisers can assess audience exposure, response and outcomes such as store visits.`],
      ['p', 'These insights can help brands understand how their DOOH activity performed and make more informed decisions about future campaigns. Rather than viewing measurement as something that happens after the campaign, it can inform how media is planned and optimised throughout the shopping season.'],

      ['h2', 'Making the most of the Black Friday window'],
      ['p', 'The opportunity for DOOH does not begin and end on November 27. Retailers can use the weeks leading up to Black Friday to build awareness, increase visibility around Thanksgiving and maintain engagement through Cyber Monday.'],
      ['p', `For advertisers, the focus should be on connecting the right message with the right audience and environment at each stage. [Programmatic DOOH](${SITE}/blog/programmatic-dooh-explained) makes this more manageable by bringing together inventory planning, audience intelligence, activation and measurement.`],
      ['p', 'As US consumers continue to move between stores, shopping centres and digital platforms, brands need to think about more than the final point of purchase. They need to be present along the way.'],
      ['p', `With its [planning](${SITE}/mw-planner), [activation](${SITE}/mw-activate) and [measurement](${SITE}/mw-measure) capabilities, Moving Walls helps advertisers make those connections and build a more coordinated presence throughout the holiday shopping season.`],
      ['cta', 'Explore OOH Advertising in the US', '/locations/united-states'],
    ],
  },
  {
    slug: 'japan-tourism-data-driven-ooh-strategy',
    title: 'Turning Dispersed Travel into Measurable Reach: A Data-Driven OOH Strategy',
    categories: [CAT.dooh, CAT.trends, CAT.dataDriven],
    image: ['japan-tourism-data-driven-ooh-strategy.webp', 'International visitors travelling across Japan, from Tokyo street screens to traditional towns and regional destinations with DOOH displays'],
    seo: [
      'Japan Tourism OOH: Reach International Visitors Beyond Tokyo',
      'Japan drew 3.1M visitors in September 2026. See how visitor spending and regional travel are shifting, and how DOOH reaches tourists beyond Tokyo.',
    ],
    content: [
      ['p', `Japan's tourism industry is evolving beyond its traditional destinations. While [Tokyo](${SITE}/locations/japan/tokyo), [Osaka](${SITE}/locations/japan/osaka) and Kyoto continue to attract international visitors, growing interest in regional travel, differences in visitor spending and changing travel preferences are reshaping the country's tourism economy.`],
      ['p', 'For advertisers, these developments offer an opportunity to understand the commercial activity generated by international tourism. From accommodation and shopping to dining and entertainment, visitor expenditure supports a wide range of industries, creating opportunities for brands operating across Japan.'],
      ['p', `The latest tourism figures highlight the scale of this opportunity. According to the [Japan National Tourism Organization (JNTO)](https://www.jnto.go.jp/news/press/20261021_monthly.html), Japan welcomed 3,103,700 international visitors in September 2026. Meanwhile, international visitor spending reached approximately ¥2.21 trillion in the third quarter of 2026, according to the [Japan Tourism Agency's tourism consumption data](${TRAVELVOICE}).`],
      ['p', 'These figures demonstrate that international tourism is not simply a measure of visitor arrivals. It represents a broader economic opportunity spanning multiple consumer industries.'],

      ['h2', 'International Visitors Do Not Represent a Single Consumer Market'],
      ['p', 'Japan attracts visitors from different countries, each contributing differently to the tourism economy.'],
      ['p', `According to the [Japan Tourism Agency's Q3 2026 data](${TRAVELVOICE}), Taiwan contributed approximately ¥381.8 billion in visitor spending, representing 17.3% of the total. China followed with ¥358.3 billion (16.2%), South Korea with ¥293.8 billion (13.3%), and the United States with ¥240.9 billion (10.9%).`],
      ['p', 'Spending patterns also differed year-on-year. Expenditure by Taiwanese visitors increased 26.2%, while South Korean visitor spending grew 45.8%. Chinese visitor spending, meanwhile, declined 39.8%.'],
      ['p', 'Average spending per international visitor reached approximately ¥233,677, representing a 6.1% increase. These differences demonstrate why international tourism should not be treated as one uniform consumer market.'],
      ['p', 'For brands, the commercial relevance of an international visitor segment depends on factors such as spending behaviour, product preferences and travel purpose. A retail brand targeting international shoppers may have different priorities from a hospitality business attracting visitors interested in premium accommodation.'],
      ['p', "Understanding these distinctions is important for businesses seeking to develop products, services and marketing initiatives around Japan's international visitor economy."],

      ['h2', "Regional Tourism Is Expanding Beyond Japan's Major Cities"],
      ['p', "Tokyo and Osaka remain important tourism centres, but international travel activity extends across Japan's regional destinations."],
      ['p', 'According to the [OECD Tourism Trends and Policies 2026 report](https://www.oecd.org/en/publications/oecd-tourism-trends-and-policies-2026_3fd3cd75-en/full-report/tourism-trends-performance-and-outlook_e87d10cf.html), Southern Kanto recorded approximately 170 million tourist nights in 2024. Kansai followed with 121 million, while Shikoku recorded approximately 15 million.'],
      ['p', 'More recent figures also highlight the recovery of regional tourism.'],
      ['p', "According to Japan Tourism Agency data reported by [The Japan Times](https://www.japantimes.co.jp/news/2026/08/14/japan/foreign-guests-number-tourism/), foreign visitor overnight stays reached approximately 179.92 million in 2025, increasing 55.6% compared with 2019. Notably, 39 of Japan's 47 prefectures recorded foreign visitor overnight stays above their pre-pandemic levels."],
      ['p', "This development is relevant to businesses looking beyond Japan's largest metropolitan markets."],
      ['p', 'Regional destinations offer different tourism experiences, from nature and outdoor activities in Hokkaido to cultural attractions in Ishikawa and local experiences in Ehime. Their growing relevance can create opportunities for regional hospitality providers, retailers, tourism organisations and local businesses.'],
      ['p', "For advertisers, this means the potential tourism market extends beyond the country's most recognised destinations. Regional tourism growth can also create new commercial opportunities for brands seeking to engage visitors across different parts of Japan."],

      ['h2', 'Changing Travel Preferences Are Creating New Opportunities'],
      ['p', 'International travellers are also showing interest in experiences that extend beyond conventional sightseeing.'],
      ['p', 'A 2026 survey by the [Development Bank of Japan and the Japan Travel Bureau Foundation](https://www.jtb.or.jp/research/asiaeuro-survey-2026/), covering 7,967 international travellers across 12 regions, identified three notable travel preferences:'],
      ['ul', [
        '**Shift:** Distributing travel across different destinations and periods to avoid congestion.',
        '**Deepen:** Seeking more immersive experiences connected to local destinations and communities.',
        '**Support:** Contributing to the preservation of tourism destinations and local communities.',
      ]],
      ['p', 'These preferences point towards a broader range of travel experiences across Japan.'],
      ['p', 'Rather than concentrating entirely on established sightseeing destinations, visitors may also explore local shopping streets, regional food destinations, cultural experiences and less familiar locations.'],
      ['p', 'This creates opportunities for businesses that serve these emerging interests. Regional hotels, restaurants, cultural attractions and local retailers can benefit from increased attention towards destination-based experiences.'],
      ['p', 'For brands, the changing tourism landscape provides a reason to consider how their offerings relate to the experiences international visitors seek when travelling through Japan.'],

      ['h2', 'What This Means for OOH Advertisers in Japan'],
      ['p', 'As international tourism expands beyond traditional hotspots, static media buying in a few metropolitan hubs is no longer sufficient. To capture high-value audiences across their entire journey, advertisers must shift from location-based buying to audience-led, data-driven OOH strategies.'],
      ['ul', [
        `**Mapping the Entire Transit Corridor:** Rather than relying solely on central Tokyo or Osaka, brands can engage travellers sequentially, from [international and regional airports](${SITE}/blog/global-airport-advertising-high-value-travelers) to bullet train hubs and local shopping districts.`,
        `**Tailoring Reach by Market Dynamics:** With strong growth from markets like Taiwan and South Korea alongside evolving preferences among Western travellers, [programmatic DOOH](${SITE}/blog/programmatic-dooh-japan-media-agencies) enables brands to align media placements and messaging with specific audience movement patterns, peak travel periods, and local cultural contexts.`,
        `**Bridging Physical Presence and Mobile Action:** [Integrating DOOH with mobile location intelligence](${SITE}/blog/connecting-the-world-of-online-to-offline) allows brands to reinforce their message on travellers' smartphones, driving measurable footfall to retail stores, dining venues, and regional attractions.`,
      ]],
      ['p', `Moving Walls empowers advertisers and agencies to navigate this fragmented landscape through a unified, data-driven platform. By combining audience intelligence with [programmatic DOOH access across both major cities and emerging regional destinations](${SITE}/locations/japan), Moving Walls helps brands [plan](${SITE}/mw-planner), [execute](${SITE}/mw-activate), and [measure](${SITE}/mw-measure) campaigns that connect with international visitors at the moments that matter most.`],

      ['h2', 'Looking Ahead'],
      ['p', `Japan's changing tourism economy is reshaping where commercial opportunities emerge. As visitor spending and travel activity extend across more destinations and industries, advertisers need to look beyond conventional tourism hotspots when considering their [OOH strategies](${SITE}/blog/japan-programmatic-dooh-market-growth).`],
      ['p', 'With its international presence and expertise in OOH media, Moving Walls helps brands and agencies explore media opportunities, navigate different market landscapes and bring campaigns to life across locations.'],
      ['h3', "Planning to Reach Japan's Growing Visitor Audience?"],
      ['p', 'Turn changing travel patterns into meaningful OOH opportunities. Partner with Moving Walls to explore media opportunities across Japan and plan campaigns that connect your brand with audiences in the environments that matter.'],
      ['cta', 'Explore OOH Opportunities in Japan', '/locations/japan'],
    ],
  },
]

for (const p of POSTS) {
  const t = px(p.seo[0], 20), d = px(p.seo[1], 14)
  if (t > 600 || d > 960) throw new Error(`SEO too wide for ${p.slug}: ${t}px/${d}px`)
  p.px = `${t}px/${d}px`
  if (await c.fetch('count(*[_type=="blogPost" && slug.current==$s && !(_id in path("drafts.**"))])', { s: p.slug })) throw new Error('Slug already published: ' + p.slug)
}
const now = new Date().toISOString()
for (const p of POSTS) {
  const asset = await c.assets.upload('image', fs.createReadStream(path.join(DIR, p.image[0])), { filename: p.image[0] })
  const featured = { _type: 'image', alt: p.image[1], asset: { _type: 'reference', _ref: asset._id } }
  await c.createOrReplace({
    _id: `drafts.blog-${p.slug}`,
    _type: 'blogPost',
    title: p.title,
    slug: { _type: 'slug', current: p.slug },
    language: 'en',
    isPublished: true,
    status: 'published',
    author: { _type: 'reference', _ref: AUTHOR },
    categories: p.categories.map((ref) => ({ _key: k(), _type: 'reference', _ref: ref })),
    featuredImage: featured,
    publishedAt: now,
    content: build(p.content),
    seo: { _type: 'seo', metaTitle: p.seo[0], metaDescription: p.seo[1], enableKeywords: false, noIndex: false, ogImage: featured },
  })
  console.log('Draft created: /blog/' + p.slug, `(SEO ${p.px})`)
}
