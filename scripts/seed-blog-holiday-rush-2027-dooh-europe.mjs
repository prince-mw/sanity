// Creates a DRAFT blog post (1 Dec 2026) by Sumaiya Shukri, publish after Dg checks it:
//   "From Holiday Rush to 2027 Planning: Where DOOH Fits in Europe's Retail Media Strategy"
//   -> /blog/holiday-rush-2027-dooh-europe-retail-media
// Source: "Europe Article Series" Google Doc, tab "From Holiday Rush to 2027". Copy verbatim.
// IAB Europe stats verified 1 Dec 2026 against the Attitudes to Retail Media 2026 PDF (Nov 2026) and the
// May 2026 Retail & Commerce Media definitions PDF. The 6 "learning window" questions became a bullet list (Dg: whichever reads better).
// End: kept the "Planning Your 2027 European Media Strategy?" H3 + line, then two buttons (Europe / Retail Media).
// Usage: node scripts/seed-blog-holiday-rush-2027-dooh-europe.mjs <path to holiday-rush-2027-dooh-europe-retail-media.webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '22e33811-51ba-4135-b645-1d7811313dc5' // Sumaiya Shukri
const CATS = ['dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe', 'L9yy56VdwBn9kA7KBsz7f5'] // DOOH, OOH Planning, Media Owners
const SITE = 'https://www.movingwalls.com'
const IAB_REPORT = 'https://iabeurope.eu/knowledge_hub/iab-europes-attitudes-to-retail-media-report-2026/'
const IAB_DEFS = 'https://iabeurope.eu/wp-content/uploads/iab-europe-retail-commerce-media-definitions-may-2026.pdf'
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
      // Link text inside bold stays link-only: the site's bold style hides the blue link colour.
      children.push({ _key: k(), _type: 'span', marks: [key], text: inner ? inner[1] : link[1] })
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
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'holiday-rush-2027-dooh-europe-retail-media',
  title: 'From Holiday Rush to 2027 Planning: Where DOOH Fits in Europe’s Retail Media Strategy',
  alt: 'From Holiday Rush to 2027 Planning: Where DOOH Fits in Europe’s Retail Media Strategy. A festive European shopping street with a large DOOH screen, audience signals, location intelligence and the shopper journey.',
  seo: [
    "Where DOOH Fits in Europe's Retail Media Strategy for 2027",
    "Retail media is moving off-site and in-store. See where DOOH fits in Europe's 2027 plans, what IAB Europe's data shows and how to measure impact.",
  ],
  content: [
    ['p', `[Black Friday](${SITE}/blog/black-friday-2026-programmatic-dooh-holiday-shoppers), Christmas and January sales put retail marketers into one of the most competitive media periods of the year.`],
    ['p', 'Search becomes more expensive. Social feeds are filled with promotions. Retailer websites and marketplaces become crowded with sponsored placements. At the same time, shoppers are moving between digital research and physical environments — commuting, visiting shopping centres, walking through high streets and entering stores.'],
    ['p', 'That creates a bigger question for marketers planning beyond the holiday rush:'],
    ['p', '**Should retail media continue to live mainly on retailer-owned digital properties, or should it follow more of the shopper journey into the physical world?**'],
    ['p', `As [European marketers](${SITE}/locations/europe) review Q4 activity and start shaping their 2027 media strategies, Digital Out-of-Home (DOOH) deserves a place in that conversation.`],
    ['p', 'Not as a replacement for on-site retail media.'],
    ['p', 'As a way to extend relevant audience, location and commerce strategies into real-world environments.'],

    ['h2', 'The Shopper Journey Does Not Stop at the Retailer Website'],
    ['p', 'Retail media has traditionally been closely associated with placements such as sponsored products, retailer search, display inventory and advertising within retailer websites and apps.'],
    ['p', 'Those remain important.'],
    ['p', 'But the shopper journey is wider.'],
    ['p', 'Someone may discover a product through social media, research it through search, visit a retailer website, encounter DOOH during their commute and later enter a physical store.'],
    ['p', 'Another shopper may see an offer while already moving through a retail district or shopping centre.'],
    ['p', 'The journey moves between **digital and physical environments**.'],
    ['p', 'That is why retail and commerce media is increasingly being discussed beyond retailer-owned websites and apps.'],
    ['p', `[IAB Europe defines commerce and retail media](${IAB_DEFS}) as using commerce or retail data for planning, execution and measurement across **on-site, off-site and in-store environments**. Its definition of off-site retail media explicitly includes inventory such as display, video, social, CTV and DOOH outside a retailer's owned digital properties.`],
    ['p', 'For marketers, this creates an opportunity to think about retail media as more than a placement.'],
    ['p', 'It becomes part of the wider shopper journey.'],

    ['h2', 'Retail Media Is Moving Beyond Experimentation'],
    ['p', 'This shift is already visible in the European market.'],
    ['p', `[IAB Europe's November 2026 Attitudes to Retail Media research](${IAB_REPORT}) found that **71% of European buyers had worked with retailers for more than a year**, while 73% reported increasing retail-media investment over the previous 12 months. At the same time, only 12% described their retail-media strategies as fully sophisticated.`],
    ['p', 'That gap is important.'],
    ['p', 'The conversation is no longer simply about whether advertisers should invest in retail media.'],
    ['p', 'It is increasingly about **how those investments connect across channels and environments**.'],
    ['p', 'Off-site activity is already part of that development. In IAB Europe\'s 2026 survey, 40% of 52 buy-side respondents investing in off-site channels selected DOOH. The report itself notes that results at these sample sizes should be treated as indicative rather than conclusive.'],
    ['p', 'The direction, however, is clear enough to matter:'],
    ['p', `[**Retail media is expanding beyond the retailer website.**](${SITE}/retail)`],

    ['h2', 'Where Does DOOH Fit?'],
    ['p', 'DOOH can create another touchpoint around the places where shopping decisions happen.'],
    ['p', 'That could include:'],
    ['ul', [
      'shopping centres and retail districts',
      'screens around stores and relevant trade areas',
      'commuter routes leading into retail environments',
      'transport hubs',
      'supermarkets and other in-store environments',
      'roadside digital screens around priority retail catchments',
    ]],
    ['p', 'But there is an important distinction.'],
    ['p', '**A DOOH screen does not become retail media simply because it happens to be near a shop.**'],
    ['p', 'The connection becomes more meaningful when audience intelligence, location, commerce context, activation and measurement work together around a retail objective.'],
    ['p', 'For example, a retailer planning a Christmas campaign might identify priority store locations and the areas that feed into them.'],
    ['p', 'DOOH could then be planned around relevant commuter routes, shopping districts or other environments where the target audience has an opportunity to encounter the campaign.'],
    ['p', 'The aim is not to follow an individual shopper from screen to checkout.'],
    ['p', 'It is to use **commerce and location intelligence to make better media decisions around relevant audiences and environments.**'],

    ['h2', 'The Holiday Season Makes This Particularly Visible'],
    ['p', 'Holiday campaigns are a useful example because shopper behaviour changes quickly across a short period.'],
    ['p', 'Black Friday can create intense promotional activity.'],
    ['p', 'Christmas shifts the conversation towards gifting, seasonal gatherings, travel and last-minute shopping.'],
    ['p', 'Then January sales create another buying moment almost immediately afterwards.'],
    ['p', 'One media strategy may therefore need to work across several different retail contexts.'],
    ['p', 'DOOH can support that strategy by extending visibility beyond already crowded online environments and into the physical places shoppers move through.'],
    ['p', 'A campaign around a city-centre retail district might prioritise one message.'],
    ['p', 'Activity around commuter routes could serve another role.'],
    ['p', 'Screens closer to individual retail locations could support locally relevant messaging where appropriate.'],
    ['p', `And where the inventory and technology support it, [contextual or dynamic creative](${SITE}/blog/contextual-dooh-europe-dynamic-creative) can help adapt activity around timing, location or other relevant conditions.`],
    ['p', 'The important point is not to add DOOH simply because it is December.'],
    ['p', 'It is to identify where **physical-world exposure adds something useful to the retail-media plan**.'],

    ['h2', 'Holiday Campaigns Can Also Become a Learning Window for 2027'],
    ['p', 'Q4 should not only be treated as a burst of media activity.'],
    ['p', 'It can also provide useful information for next year\'s planning.'],
    ['p', 'As campaigns finish, marketers can ask:'],
    ['ul', [
      'Which environments created useful audience opportunities?',
      'Which locations complemented search, social or retailer media activity?',
      'Did particular store catchments or shopping districts warrant greater attention?',
      `Which [buying approaches](${SITE}/blog/programmatic-dooh-vs-direct-buying-in-europe-which-fits) worked best for the campaign?`,
      'Which signals were useful enough to carry into future measurement?',
      'And where could DOOH play a clearer role in the 2027 media mix?',
    ]],
    ['p', 'These questions turn a holiday campaign into more than a seasonal activation.'],
    ['p', 'They create a feedback loop for the next planning cycle.'],
    ['p', 'That is particularly valuable as brands begin to connect retail-media investment with broader digital and omnichannel strategies.'],

    ['h2', 'Measurement Will Matter More in 2027'],
    ['p', 'There is also a reason this discussion cannot stop at inventory.'],
    ['p', 'Measurement remains one of retail media\'s biggest challenges.'],
    ['p', `IAB Europe's 2026 research found that **61% of European buyers identified a lack of measurement and reporting as a barrier to further retail-media investment**. Buyer expectations are also changing: 66% prioritised unified online and offline reporting, 63% wanted new-to-brand or new-to-category measurement, and 57% identified [incrementality](${SITE}/blog/guide-to-dooh-measurement-and-incrementality) as a desired measurement capability.`],
    ['p', 'That tells us something important about 2027.'],
    ['p', 'Marketers increasingly want to understand how different parts of the shopper journey work together.'],
    ['p', 'For DOOH, that means measurement should begin with the campaign objective rather than being added afterwards.'],
    ['p', 'A useful framework might consider:'],
    ['p', '**Delivery → Audience opportunity → Relevant signal → Comparison → Learning**'],
    ['p', 'For one campaign, the relevant signal may be audience reach.'],
    ['p', 'For another, it could be store visitation, website activity or another business outcome where suitable data and methodology are available.'],
    ['p', 'The objective is not to promise a perfect connection between every exposure and every purchase.'],
    ['p', 'It is to build enough evidence to understand **what the physical-media activity contributed to the wider retail strategy.**'],

    ['h2', 'The 2027 Opportunity Is Better Connection, Not More Placements'],
    ['p', 'This is perhaps the more important shift.'],
    ['p', 'Retail media does not need another collection of disconnected inventory.'],
    ['p', 'Brands already manage multiple platforms, retailers, data sources, media owners and measurement environments.'],
    ['p', 'Adding DOOH without connecting those pieces simply creates another media silo.'],
    ['p', 'The opportunity for 2027 is different:'],
    ['p', `**Connect commerce audiences with** [**location intelligence**](${SITE}/mw-science)**.**`],
    ['p', '**Connect digital planning with physical environments.**'],
    ['p', '**Connect campaign activation with delivery information.**'],
    ['p', '**Connect online and offline measurement more coherently.**'],
    ['p', 'That turns DOOH from an additional placement into part of a wider media strategy.'],

    ['h2', 'For Retail Media Owners, the Opportunity Is Growing Too'],
    ['p', 'The shift towards connected retail media also creates an opportunity for retail media owners operating digital screens across stores, shopping centres and other physical environments.'],
    ['p', 'As advertisers look for more ways to connect retail audiences with off-site and in-store media, media owners need more than screens. They need the technology and workflows to organise inventory, make it accessible to relevant demand, manage campaigns and provide clearer delivery and performance reporting.'],
    ['p', `This is where [Moving Walls' MediaTech services](${SITE}/media-owners) can support retail media owners — helping connect digital inventory, campaign operations, demand channels and measurement within a more structured media workflow.`],
    ['p', 'For retail media owners planning for 2027, the opportunity is not simply to add more screens. It is to make existing physical-media inventory easier for advertisers and agencies to discover, activate and evaluate.'],

    ['h2', 'Use the Holiday Rush to Plan Smarter for 2027'],
    ['p', 'Black Friday, Christmas and January sales are among the busiest periods in the retail calendar.'],
    ['p', 'But they are also useful moments to understand how customers move between channels, locations and shopping environments.'],
    ['p', 'As you review your 2026 campaigns, the question should not only be:'],
    ['p', '**“Which channels performed during Q4?”**'],
    ['p', 'Ask:'],
    ['p', '**“Where could our 2027 retail-media strategy connect more of the shopper journey?”**'],
    ['p', 'For some campaigns, the answer will remain predominantly on-site.'],
    ['p', 'For others, off-site digital media and physical retail environments will play a larger role.'],
    ['p', 'And where audience, location and commerce objectives align, DOOH can help extend retail-media strategies into the real world.'],
    ['p', 'The opportunity for 2027 is not simply to add more screens.'],
    ['p', 'It is to make the media journey more connected.'],
    ['h3', 'Planning Your 2027 European Media Strategy?'],
    ['p', `**Explore how Moving Walls can help connect retail audiences, location intelligence and DOOH planning, activation and measurement** [**across European markets**](${SITE}/locations/europe)**.**`],
    ['cta2', 'Explore DOOH in Europe', '/locations/europe', 'Explore Retail Media', '/retail'],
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
