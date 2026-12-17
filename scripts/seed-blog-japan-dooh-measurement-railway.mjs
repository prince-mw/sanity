// Creates two DRAFT blog posts (15 Dec 2026) by Sherlee Mujipur Rahiman, publish after Dg checks them:
//   A1 "DOOH Measurement in Japan: How Brands Can Track Advertising Effectiveness"
//      -> /blog/dooh-measurement-japan-advertising-effectiveness
//   A2 "How Japan's Railway Advertising Networks Create Opportunities During Peak Travel Seasons"
//      -> /blog/japan-railway-advertising-peak-travel-seasons
// Source: Google Doc "Japan Article" (tabs t.0 = Article 1, t.qpg6hgzb2zjw = Article 2), images by Sherlee (Canva AI).
// Copy verbatim except (Dg 15 Dec): Brand Lift credited to MW Measure (A1), "MW Planner, MW Science and MW Measure" (A2);
// A1 duplicated "While these figures…" paragraph dropped; A2 missing space after "displays." fixed; A2 closing line's
// link taken out of bold; "Source: Canva AI" caption dropped. JR East station figures kept as written (Dg: use as is —
// not verified, jreast.co.jp blocks automated downloads).
// Verified: Dentsu 2025 Advertising Expenditures in Japan (JP release 0305-011003: outdoor ¥304.2bn +5.3%, transit
// ¥173.6bn +8.6%; EN release 0305-011006 linked by Sherlee).
// Usage: node scripts/seed-blog-japan-dooh-measurement-railway.mjs <dir with the 3 .webp images>
import fs from 'fs'
import path from 'path'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const DIR = process.argv[2]
const img = (n) => { const f = path.join(DIR || '', n); if (!fs.existsSync(f)) throw new Error('Missing image ' + f); return f }
const AUTHOR = '777f6b27-d404-4ed9-b843-99dcf07d5d5f' // Sherlee Mujipur Rahiman
const SITE = 'https://www.movingwalls.com'
const DENTSU = 'https://www.dentsu.co.jp/en/news/release/2026/0305-011006.html'
const JR = 'https://www.jreast.co.jp/company/ir/library/factbook/pdf/data.pdf'
const A1_SLUG = 'dooh-measurement-japan-advertising-effectiveness'
const A2_SLUG = 'japan-railway-advertising-peak-travel-seasons'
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
const upload = async (file, name) => (await c.assets.upload('image', fs.createReadStream(file), { filename: name + '.webp' }))._id
const build = async (items) => {
  const out = []
  for (const [type, ...a] of items) {
    if (type === 'p') out.push(block('normal', a[0]))
    else if (type === 'h2' || type === 'h3') out.push(block(type, a[0]))
    else if (type === 'ul') out.push(...a[0].map((t) => block('normal', t, { listItem: 'bullet', level: 1 })))
    else if (type === 'img') out.push({ _key: k(), _type: 'image', asset: { _type: 'reference', _ref: await upload(img(a[0]), a[0].replace('.webp', '')) }, alt: a[1] })
    else if (type === 'cta') out.push({ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left' })
    else throw new Error('Unknown item ' + type)
  }
  return out
}

const POSTS = [
  {
    slug: A1_SLUG,
    title: 'DOOH Measurement in Japan: How Brands Can Track Advertising Effectiveness',
    featured: ['dooh-measurement-japan.webp', 'Large digital screen showing a fragrance ad above a busy Tokyo business district walkway, with an elevated railway behind'],
    cats: ['05fd385f-14a8-4108-98ab-cdfaa1669eb3', 'dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSZF0'], // Measuring OOH Effectiveness, DOOH, Data Driven OOH
    seo: [
      'DOOH Measurement in Japan: Tracking Ad Effectiveness',
      'Go beyond screen plays. Learn how impressions, reach, mobility data and Brand Lift Studies help brands measure DOOH effectiveness in Japan.',
    ],
    content: [
      ['p', `[Japan's](${SITE}/locations/japan) Digital Out-of-Home (DOOH) advertising landscape is evolving as digital screens become increasingly integrated into railway stations, commercial districts, shopping centres and other high-traffic environments. As advertisers expand their use of these networks, the need to understand campaign performance is becoming just as important as securing the right media placements.`],
      ['p', 'For brands and agencies, campaign success is no longer determined by screen visibility alone. Advertisers want to understand how many people their campaigns reach, which audiences they connect with and whether exposure contributes to meaningful changes in brand perception.'],
      ['p', "This is bringing measurement and accountability into sharper focus across Japan's DOOH ecosystem."],

      ['h2', "Japan's DOOH Market Is Creating New Measurement Requirements"],
      ['p', 'Japan has an established outdoor advertising environment supported by extensive transit networks, commercial centres and digital signage infrastructure.'],
      ['p', `According to [Dentsu's 2025 Advertising Expenditures in Japan report](${DENTSU}), outdoor advertising expenditure reached ¥304.2 billion in 2025, increasing 5.3% year on year. Transportation advertising expenditure reached ¥173.6 billion, growing 8.6%.`],
      ['p', 'While these figures cover broader outdoor and transportation advertising categories rather than DOOH alone, they highlight the commercial importance of physical media environments in Japan.'],
      ['p', `As digital screen networks become more connected and [programmatic DOOH](${SITE}/blog/japan-programmatic-dooh-market-growth) adoption develops, advertisers need measurement approaches that can provide greater visibility into campaign delivery and performance.`],

      ['h2', 'Moving Beyond Screen Exposure'],
      ['p', 'One of the key challenges in DOOH measurement is distinguishing between an advertisement being played on a screen and an individual having an opportunity to see it.'],
      ['p', "A screen's location, operating hours, audience movement and campaign delivery all influence how exposure should be evaluated."],
      ['p', 'For example, a digital screen inside a busy railway station may generate substantial audience movement throughout the day. However, the audience profile and exposure opportunities can differ depending on the station area, time period and direction of movement.'],
      ['p', 'Similarly, screens located in shopping districts may attract different audience groups during weekdays and weekends.'],
      ['p', 'To understand these differences, advertisers need to consider multiple measurement inputs:'],
      ['ul', [
        '**Impressions:** Estimated advertising exposures generated by campaign delivery.',
        '**Reach:** The estimated number of unique individuals exposed to a campaign.',
        '**Frequency:** The average number of exposure opportunities per individual.',
        '**Audience composition:** Insights into the demographic and behavioural characteristics of audiences in a media environment.',
        '**Campaign delivery:** Whether advertisements were played according to the agreed schedule and media plan.',
      ]],
      ['p', 'Together, these metrics provide a more complete view of campaign delivery than screen play counts alone.'],

      ['h2', 'The Role of Audience and Mobility Data'],
      ['p', 'Audience and mobility data can add another layer to DOOH campaign measurement.'],
      ['p', 'In Japan, understanding how people move through transport networks, commercial districts and retail environments can help advertisers evaluate the audience opportunities associated with different screen locations.'],
      ['p', `For instance, a brand targeting working professionals may prioritise selected railway stations and business districts. A retail advertiser may focus on shopping areas where its intended audience is more likely to spend time.`],
      ['p', `By combining [location intelligence with appropriate audience data](${SITE}/blog/japan-ooh-advertising-audience-intelligence), campaign planners can better understand the environments in which their advertisements are delivered.`],

      ['h2', 'Measuring Brand Impact Beyond Impressions'],
      ['p', 'While delivery metrics help advertisers understand campaign exposure, they do not independently establish whether advertising changed consumer perceptions.'],
      ['p', `This is where [Brand Lift Studies](${SITE}/blog/how-brand-lift-studies-are-reshaping-ooh-measurement) can provide additional insight.`],
      ['p', 'A Brand Lift Study compares responses from an audience exposed to a campaign with those from an appropriate control group that was not exposed. Depending on the study design, advertisers can evaluate changes across metrics such as:'],
      ['ul', ['Brand awareness', 'Advertising recall', 'Brand consideration', 'Brand favourability', 'Purchase intent']],
      ['p', `For example, a consumer electronics brand running a DOOH campaign across selected [Tokyo](${SITE}/locations/japan/tokyo) locations may want to understand whether the campaign improved awareness of a particular product.`],
      ['p', 'By comparing exposed and control audiences through a structured research methodology, the brand can evaluate whether differences in responses are associated with campaign exposure.'],
      ['p', 'This approach helps connect physical advertising activity with outcomes that matter to marketing teams.'],

      ['h2', 'How Technology Can Support DOOH Measurement in Japan'],
      ['p', 'Measurement becomes more valuable when it is connected to the wider campaign process, rather than treated as a separate reporting activity.'],
      ['p', 'Technology platforms can help bring together inventory information, audience intelligence, campaign activation and performance reporting.'],
      ['p', 'Moving Walls supports the OOH ecosystem through its technology solutions for planning, activation and measurement.'],
      ['p', `In Japan, its work with JR East Marketing & Communications (jeki) through [MASTRUM](${SITE}/blog/mastrum-a-new-benchmark-for-ooh-in-japan) reflects how technology can support the evolving digital OOH ecosystem. Moving Walls also offers measurement capabilities through [MW Measure](${SITE}/mw-measure), including Brand Lift Studies that help advertisers assess changes in brand awareness, consideration and purchase intent. These studies provide a broader perspective on campaign effectiveness beyond advertising delivery.`],

      ['h2', 'What Advertisers Should Consider When Evaluating DOOH Campaigns'],
      ['p', 'As measurement capabilities develop, advertisers and agencies should assess more than the number of impressions reported at the end of a campaign.'],
      ['p', 'A structured evaluation should consider:'],
      ['ul', [
        "**Media environment:** Are the selected screens relevant to the campaign's target audience?",
        '**Audience opportunity:** What audience and mobility data supports the estimated exposure?',
        '**Delivery verification:** Were advertisements played according to the planned campaign schedule?',
        '**Measurement methodology:** Are impressions, reach and frequency calculated using clearly defined methods?',
        '**Brand outcomes:** Can the campaign be evaluated through suitable research, including Brand Lift Studies?',
        '**Actionable reporting:** Can the findings inform future media planning and budget allocation?',
      ]],
      ['p', 'These considerations help brands evaluate the quality of their DOOH investment and make more informed decisions when planning future campaigns.'],

      ['h2', 'The Future of DOOH Measurement in Japan'],
      ['p', "As Japan's DOOH ecosystem becomes increasingly connected, measurement will play a greater role in how advertisers assess media value."],
      ['p', 'The ability to understand audience exposure, verify campaign delivery and evaluate brand impact can help strengthen confidence in digital outdoor advertising as part of a broader media strategy.'],
      ['p', 'For advertisers, the focus is shifting from simply knowing where an advertisement appeared to understanding the audiences it reached and the impact it created.'],
      ['p', 'For agencies and media owners, stronger measurement capabilities can improve campaign transparency and support more informed conversations around inventory value.'],
      ['p', `Moving Walls continues to support the evolution of the OOH ecosystem through its technology solutions, helping make DOOH campaigns more measurable and accountable across Japan and international markets. For seasonal planning, see how [Japan's railway advertising networks create opportunities during peak travel seasons](${SITE}/blog/${A2_SLUG}).`],
      ['p', `**Planning a DOOH campaign in Japan?** [Get in touch with our team](${SITE}/locations/japan) to explore the possibilities.`],
      ['cta', 'Explore OOH in Japan', '/locations/japan'],
    ],
  },
  {
    slug: A2_SLUG,
    title: "How Japan's Railway Advertising Networks Create Opportunities During Peak Travel Seasons",
    featured: ['japan-railway-shinjuku.webp', 'Digital screen with a holiday travel ad showing Mount Fuji and cherry blossoms in a Shinjuku Station concourse, with commuters walking past'],
    cats: ['dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe', 'dsdzDBKQU3TOwM9o6lSZyU'], // DOOH, OOH Planning, OOH Insights and Trends
    seo: [
      'Japan Railway Advertising: Peak Travel Season Opportunities',
      'From Golden Week to Obon and autumn foliage, see how railway DOOH in Japan helps brands reach travellers in peak seasons and measure results.',
    ],
    content: [
      ['p', `Japan's railway network plays an important role in everyday mobility, connecting major cities, commercial districts, residential areas and popular travel destinations. During peak travel seasons, passenger movement patterns shift as people travel for holidays, family visits, shopping and leisure activities.`],
      ['p', `For brands, these periods offer opportunities to reach audiences across railway stations, transit corridors and surrounding commercial environments. With the growing presence of digital screens across Japan's transport infrastructure, [railway advertising](${SITE}/japan-transit-media-guide) is becoming an important part of Digital Out-of-Home (DOOH) campaign planning.`],
      ['p', 'Understanding how passenger movement changes throughout the year can help brands identify relevant locations, develop seasonal campaigns and make more informed media planning decisions.'],

      ['h2', "Japan's Railway Network: An Important Advertising Environment"],
      ['p', 'Railway stations in Japan serve as major hubs for daily mobility, commercial activity and social interaction. They connect commuters with workplaces, shopping destinations, entertainment districts and residential areas, creating advertising environments that attract diverse audience groups throughout the day.'],
      ['p', `Major stations such as Shinjuku, Shibuya, [Tokyo](${SITE}/locations/japan/tokyo) and [Osaka-Umeda](${SITE}/locations/japan/osaka) offer multiple touchpoints for brands through station concourses, platforms, passageways and large-format digital displays. The scale of passenger movement is particularly evident in Tokyo's major railway hubs. [JR East's Fact Book 2026](${JR}) reports total daily average passenger use, including transfers, of approximately 3.65 million at Shinjuku, 2.89 million at Shibuya and 2.48 million at Tokyo Station. These figures reflect aggregated station usage across railway operators and demonstrate the scale of activity across some of the city's busiest transport environments.`],
      ['p', 'Beyond passenger movement, railway stations are closely connected to surrounding retail, office and commercial developments. This makes transit locations relevant components of broader, location-led OOH and DOOH media strategies.'],

      ['h2', 'How Peak Travel Seasons Change Audience Movement'],
      ['p', 'Japan has several major travel periods throughout the year. During these periods, passenger movement can shift from regular commuting patterns towards leisure travel, family visits and intercity journeys.'],
      ['p', 'These seasonal changes present different media planning considerations depending on the audience, destination and campaign objectives.'],
      ['h3', 'Golden Week: Reaching Audiences During Spring Travel'],
      ['p', "Golden Week, which takes place from late April to early May, is one of Japan's busiest holiday periods. A series of national holidays encourages domestic travel, leisure activities and visits to popular destinations."],
      ['p', 'During this period, railway stations and major transport connections become important touchpoints for travellers moving between cities.'],
      ['p', 'Brands in travel, hospitality, food and beverages, retail and entertainment can consider transit DOOH placements around major departure and arrival points.'],
      ['p', 'For example, a hotel brand could use digital screens at major railway stations to build awareness among people planning domestic trips, while a retail brand could focus on commercial districts and shopping destinations.'],
      ['h3', 'Obon: Connecting with Audiences During Summer Travel'],
      ['p', 'Obon, generally observed in mid-August, is a traditional period when many people return to their hometowns to spend time with family.'],
      ['p', 'This holiday period brings distinct travel patterns, particularly around railway stations and intercity transport connections.'],
      ['p', 'Brands can use these transit environments to communicate with audiences travelling for family gatherings and summer holidays.'],
      ['p', 'Travel companies, hospitality brands, food and beverage businesses and consumer brands can align their messaging with these seasonal journeys.'],
      ['h3', 'Cherry Blossom Season: Reaching Leisure and Sightseeing Audiences'],
      ['p', 'The cherry blossom season, generally occurring between March and April depending on the region, attracts both domestic and international visitors.'],
      ['p', 'Railway networks connecting popular sightseeing destinations become relevant advertising environments during this period.'],
      ['p', 'For example, brands can consider digital placements around stations serving popular cherry blossom destinations, shopping areas and entertainment districts.'],
      ['p', `Travel-related businesses, restaurants, lifestyle brands and retail advertisers can use these locations to reach [audiences exploring Japan](${SITE}/blog/japan-tourism-data-driven-ooh-strategy) during spring.`],
      ['h3', 'Autumn Foliage Season: Connecting with Regional Travellers'],
      ['p', 'Between October and November, autumn foliage attracts visitors to destinations across Japan.'],
      ['p', 'Travel activity around regional railway connections and stations serving popular sightseeing areas can support seasonal media campaigns.'],
      ['p', 'For hospitality, tourism, retail and lifestyle brands, this period offers another opportunity to align advertising placements with travel-related audience movement.'],
      ['img', 'japan-mall-dooh.webp', 'Digital pillar screens showing a handbag ad in a busy Japanese shopping mall concourse'],

      ['h2', 'Why Railway DOOH Matters During Peak Travel Periods'],
      ['p', 'Railway advertising allows brands to communicate with audiences throughout their journeys. Digital screens across stations and transit environments add flexibility to how campaigns are planned and delivered.'],
      ['p', 'Several characteristics make railway DOOH relevant for seasonal media strategies.'],
      ['h3', '1. Access to Different Audience Environments'],
      ['p', 'Railway stations bring together commuters, domestic travellers, international visitors and local residents. Advertisers can select locations based on the audience environments most relevant to their campaign objectives.'],
      ['h3', '2. Opportunities Across the Passenger Journey'],
      ['p', 'Passengers interact with different advertising environments as they enter stations, move through concourses, wait on platforms and connect to other transport services. These touchpoints provide multiple opportunities for brands to communicate with audiences throughout their journeys.'],
      ['h3', '3. Location-Relevant Campaign Planning'],
      ['p', 'Brands can select advertising locations based on nearby commercial areas, transport connections and seasonal destinations. This helps align media placements with relevant audience movement and campaign objectives.'],
      ['h3', '4. Digital Creative Flexibility'],
      ['p', 'Digital screens allow advertisers to update campaign creatives and manage scheduled advertising delivery across participating networks. This supports seasonal messaging, promotional campaigns and different communication requirements.'],

      ['h2', 'Planning Railway DOOH Campaigns Around Seasonal Demand'],
      ['p', 'Effective transit advertising requires more than selecting stations with high passenger volumes. Advertisers need to consider how audience movement, campaign objectives and location relevance work together.'],
      ['p', 'For example, a campaign targeting domestic travellers during Golden Week may require a different location strategy from one designed to reach international visitors during the cherry blossom season.'],
      ['p', 'Audience intelligence can help advertisers evaluate potential media locations and understand the audience characteristics associated with different environments.'],
      ['p', `[Programmatic DOOH](${SITE}/blog/programmatic-dooh-japan-media-agencies) can further support campaign activation by enabling automated transactions and advertising delivery across participating digital screen networks.`],
      ['p', 'This allows advertisers and agencies to manage campaigns across multiple locations with greater flexibility, subject to available inventory and platform capabilities.'],

      ['h2', 'Measuring the Effectiveness of Transit DOOH Campaigns'],
      ['p', 'As investment in railway advertising grows, understanding campaign performance becomes increasingly important.'],
      ['p', 'Campaign evaluation can consider several factors, including estimated impressions, audience reach, frequency and campaign delivery.'],
      ['p', 'Beyond exposure metrics, advertisers may also use Brand Lift Studies to assess whether a campaign has contributed to changes in brand awareness, advertising recall or consideration.'],
      ['p', 'For instance, a travel brand running a campaign across selected railway stations may want to evaluate whether its advertising improved awareness of its services among the intended audience.'],
      ['p', `Combining campaign delivery information with appropriate measurement methodologies provides a more comprehensive view of advertising effectiveness. Read more in our guide to [DOOH measurement in Japan](${SITE}/blog/${A1_SLUG}).`],

      ['h2', 'Making Railway Advertising More Connected Through Technology'],
      ['p', 'Technology is playing an increasingly important role in how advertisers discover, plan and activate DOOH campaigns.'],
      ['p', 'Moving Walls supports the OOH ecosystem through solutions that connect inventory discovery, audience intelligence, campaign activation and measurement.'],
      ['p', `In Japan, its partnership with JR East Marketing & Communications (jeki) through [MASTRUM](${SITE}/blog/mastrum-a-new-benchmark-for-ooh-in-japan) supports the development of programmatic DOOH infrastructure.`],
      ['p', "MASTRUM is designed to support impression-based OOH advertising, media trading and automated campaign delivery, helping connect Japan's OOH ecosystem with technology-enabled advertising transactions."],
      ['p', `Through solutions such as [MW Planner](${SITE}/mw-planner), [MW Science](${SITE}/mw-science) and [MW Measure](${SITE}/mw-measure), Moving Walls also supports campaign planning and measurement, helping advertisers make more informed decisions across their OOH investments.`],

      ['h2', "Looking Ahead: The Role of Transit DOOH in Japan's Advertising Landscape"],
      ['p', "Japan's railway networks offer advertisers ways to reach audiences across different locations and travel occasions throughout the year. From Golden Week and Obon to spring sightseeing and autumn travel, changing passenger movement creates distinct considerations for seasonal media planning."],
      ['p', `[Connect with Moving Walls](${SITE}/locations/japan) to explore transit media opportunities and plan audience-led campaigns across Japan's railway networks.`],
      ['cta', 'Explore OOH in Japan', '/locations/japan'],
    ],
  },
]

for (const P of POSTS) {
  const t = px(P.seo[0], 20), d = px(P.seo[1], 14)
  if (t > 600 || d > 960) throw new Error(`${P.slug} SEO too wide: ${t}px/${d}px`)
  if (await c.fetch('count(*[_type=="blogPost" && slug.current==$s && !(_id in path("drafts.**"))])', { s: P.slug })) throw new Error('Slug already published: ' + P.slug)
}
for (const P of POSTS) {
  const featured = { _type: 'image', alt: P.featured[1], asset: { _type: 'reference', _ref: await upload(img(P.featured[0]), P.slug) } }
  await c.createOrReplace({
    _id: `drafts.blog-${P.slug}`,
    _type: 'blogPost',
    title: P.title,
    slug: { _type: 'slug', current: P.slug },
    language: 'en',
    isPublished: true,
    status: 'published',
    author: { _type: 'reference', _ref: AUTHOR },
    categories: P.cats.map((ref) => ({ _key: k(), _type: 'reference', _ref: ref })),
    featuredImage: featured,
    publishedAt: new Date().toISOString(),
    content: await build(P.content),
    seo: { _type: 'seo', metaTitle: P.seo[0], metaDescription: P.seo[1], enableKeywords: false, noIndex: false, ogImage: featured },
  })
  console.log(`Draft created: /blog/${P.slug} (SEO ${px(P.seo[0], 20)}px/${px(P.seo[1], 14)}px)`)
}
