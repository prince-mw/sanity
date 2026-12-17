// Creates a DRAFT blog post (16 Dec 2026) by Sumaiya Shukri, publish after Dg checks it:
//   "From Search to Store: How DOOH Can Connect Europe's Holiday Shopper Journey"
//   -> /blog/europe-holiday-shopper-journey-search-to-store
// Source: Google Doc "Europe Article Series", tab t.mc0besvgd1r5. Copy verbatim except "across nine European markets"
// added to the Mastercard sentence (Dg OK). Added: internal links on existing wording + one button to /locations/europe.
// Verified 16 Dec 2026: Mastercard Economics Institute release (10 Nov 2026) — +3.4% YoY, 1 Nov–26 Dec, 9 European markets;
// "increasingly digital… experiences, travel and local businesses". Toys/jewellery/cosmetics final-days line NOT verified
// (mastercard.com blocks automated downloads) — Dg: use as is.
// Usage: node scripts/seed-blog-europe-search-to-store.mjs <path to featured .webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '22e33811-51ba-4135-b645-1d7811313dc5' // Sumaiya Shukri
const CATS = ['dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe', 'dsdzDBKQU3TOwM9o6lSZyU'] // DOOH, OOH Planning, OOH Insights and Trends
const SITE = 'https://www.movingwalls.com'
const MC = 'https://www.mastercard.com/gb/en/news-and-trends/press/2026/november/the-trends-shaping-europe-holiday-season.html'
const B = (s) => `${SITE}/blog/${s}`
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
  if (type === 'h2' || type === 'h3') return [block(type, a[0])]
  if (type === 'ul') return a[0].map((t) => block('normal', t, { listItem: 'bullet', level: 1 }))
  if (type === 'table') return [{ _key: k(), _type: 'tableBlock', design: 'modern', striped: true, bordered: true, headers: a[0], rows: a[1].map((cells) => ({ _key: k(), _type: 'tableRow', cells })) }]
  if (type === 'cta') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left' }]
  throw new Error('Unknown item ' + type)
})

const P = {
  slug: 'europe-holiday-shopper-journey-search-to-store',
  title: "From Search to Store: How DOOH Can Connect Europe's Holiday Shopper Journey",
  alt: 'Shopper searching for holiday gifts on a phone, with a path leading to festive DOOH screens on a European shopping street and station',
  seo: [
    "From Search to Store: DOOH and Europe's Holiday Shopper",
    'Holiday shoppers move from search to store. See how DOOH connects digital campaigns with the places Europeans shop, and how to measure it.',
  ],
  content: [
    ['p', 'Holiday shopping rarely happens in one place.'],
    ['p', 'A consumer might discover a product through search, social media or an AI-powered recommendation, compare options online, visit a retailer website and then head into a city centre or shopping district before making a purchase.'],
    ['p', 'For marketers, that creates a familiar challenge.'],
    ['p', 'Digital channels can help influence discovery and consideration, but the shopper does not stay on a digital screen throughout the journey.'],
    ['p', 'They move.'],
    ['p', 'And during December, that movement becomes particularly important.'],
    ['p', `[Mastercard Economics Institute expects European holiday retail spending](${MC}) to increase by 3.4% year on year across nine European markets between 1 November and 26 December 2026. Ecommerce continues to drive strong seasonal growth, but physical stores remain central to the holiday shopping experience — particularly in the final days before Christmas for categories such as toys, jewellery and cosmetics.`],
    ['p', 'For advertisers and agencies, the opportunity is therefore not to choose between digital and physical media.'],
    ['p', 'It is to connect them more intelligently.'],
    ['p', 'That is where Digital Out-of-Home (DOOH) can play a useful role.'],

    ['h2', 'Holiday Shopping Is No Longer a Straight Line'],
    ['p', 'The traditional shopper journey is difficult to map as a neat sequence. Someone might begin with a Google search.'],
    ['p', 'Another shopper may discover a product on social media.'],
    ['p', 'Increasingly, AI tools are also influencing how consumers research products, compare options and find value during the holiday period. Mastercard describes the 2026 European holiday shopper as increasingly digital, while still spending on experiences, travel and local businesses.'],
    ['p', 'But digital discovery is only one part of the journey.'],
    ['p', 'The same consumer may later commute into a city centre, pass through a railway station, visit a shopping district and eventually walk into a physical store.'],
    ['p', 'For a digital marketer, that creates a gap. You may have a clear strategy for reaching someone while they are searching, browsing or scrolling.'],
    ['p', 'What happens when they leave the screen?'],
    ['p', `DOOH creates an opportunity to [extend the campaign](${B('add-dooh-to-digital-campaigns-europe')}) into the physical environments shoppers move through.`],

    ['h2', 'From Digital Intent to Physical Location'],
    ['p', 'Adding DOOH does not mean attempting to identify an individual who searched for a particular product and follow them through the city.'],
    ['p', 'The opportunity is broader.'],
    ['p', 'Digital campaign intelligence can help marketers understand which audiences matter, which locations are relevant and when those environments become important.'],
    ['p', 'A Christmas gifting campaign, for example, might prioritise:'],
    ['ul', [
      'commuter routes leading into major shopping areas',
      'city-centre retail districts',
      'transport hubs',
      'shopping centres',
      'screens around relevant store catchments',
      'high-footfall environments during key shopping periods',
    ]],
    ['p', 'The digital audience strategy remains important. DOOH adds the location and time dimension.'],
    ['p', `Moving Walls describes this approach as translating audience strategies into physical-world signals such as location, mobility patterns, venue types, dayparts and contextual conditions to help [inform media selection](${SITE}/mw-planner).`],
    ['p', 'The question becomes less about finding any available screen and more about:'],
    ['p', '**Where does this audience become relevant in the real world?**'],

    ['h2', 'December Is Not One Shopping Moment'],
    ['p', 'Holiday campaigns can also make the mistake of treating December as one long promotional period.'],
    ['p', 'Shopper needs change quickly.'],
    ['p', 'Early December may still involve product discovery, comparison and gift planning.'],
    ['p', 'As Christmas approaches, availability and convenience can become more important.'],
    ['p', 'The final days before Christmas often bring shoppers back into physical retail environments as they look for products they can buy immediately.'],
    ['p', "Mastercard's latest European holiday research specifically notes that physical stores remain particularly important in those final days, even as ecommerce continues to grow strongly across the season."],
    ['p', 'Then the context changes again.'],
    ['p', 'Christmas gives way to Boxing Day activity, post-holiday promotions and January sales.'],
    ['p', 'The campaign message that made sense at the beginning of December may not be the most useful message four weeks later.'],
    ['p', 'For DOOH, that creates an opportunity to think about where and when the media appears, rather than simply extending one static Christmas creative across the entire period.'],

    ['h2', 'The Message Can Change With the Shopping Moment'],
    ['p', 'This does not require dozens of creative variations.'],
    ['p', 'It requires a reason for the creative to change.'],
    ['p', 'A campaign might use an inspirational gifting message earlier in December.'],
    ['p', 'Closer to Christmas, it could shift towards immediacy or store relevance.'],
    ['p', 'After Christmas, the same media locations could support sale or new-year messaging.'],
    ['p', `Where the inventory and campaign setup allow, [contextual signals](${B('contextual-dooh-europe-dynamic-creative')}) such as location, time of day, weather or proximity to a retail environment can also help determine which creative is appropriate.`],
    ['p', 'The principle is simple:'],
    ['p', '**The shopper moment should inform the message.**'],
    ['p', 'This is particularly useful in DOOH because the physical environment already provides context.'],
    ['p', 'A screen in a railway station is not the same media moment as one directly outside a shopping centre.'],
    ['p', 'Good planning recognises that difference.'],

    ['h2', 'DOOH Should Complement Digital Activity, Not Compete With It'],
    ['p', `This is where the channel becomes more interesting for [performance marketers](${B('why-european-performance-marketers-expanding-dooh')}).`],
    ['p', 'DOOH does not need to replace search, social, display or retail media.'],
    ['p', 'It can support the same campaign by creating additional exposure when the audience is away from those channels.'],
    ['p', 'Imagine a consumer who has already encountered a brand through digital activity.'],
    ['p', 'Later that day, they travel through a major shopping district where the same campaign is visible on DOOH.'],
    ['p', 'The objective is not to claim that the second exposure caused a purchase.'],
    ['p', 'It is to create a more connected campaign across the environments where the shopper journey is actually taking place.'],
    ['p', 'For marketers facing crowded online channels during the holiday season, this creates another opportunity to maintain visibility without simply increasing frequency within the same digital environments.'],

    ['h2', 'Buying Should Follow the Shopper Journey'],
    ['p', 'Once the relevant environments are clear, the buying route becomes easier to decide.'],
    ['p', 'Some campaigns may need fixed premium placements around specific retail destinations.'],
    ['p', `[Direct buying](${B('programmatic-dooh-vs-direct-buying-in-europe-which-fits')}) can make sense in those situations.`],
    ['p', `Other campaigns may benefit from greater flexibility around locations, timing or contextual activation, making [programmatic DOOH](${SITE}/mw-activate) useful where suitable inventory is available.`],
    ['p', 'Some may use both.'],
    ['p', 'The important point is that the buying method should come after the media decision.'],
    ['p', 'Start with:'],
    ['p', 'Who matters?'],
    ['p', 'Where are they relevant?'],
    ['p', 'Which shopping moments matter?'],
    ['p', 'Then determine which inventory and activation method best supports that strategy.'],
    ['p', 'That keeps DOOH connected to the wider media plan rather than turning it into a separate outdoor buying exercise.'],

    ['h2', 'Measurement Should Follow the Same Journey'],
    ['p', 'The same principle applies to measurement.'],
    ['p', 'A holiday DOOH campaign should not begin with the assumption that every screen exposure can be directly connected to a transaction.'],
    ['p', 'Instead, teams can build a clearer picture across several layers.'],
    ['p', 'First, verify what actually ran.'],
    ['p', 'Then understand the audience opportunity around the selected locations.'],
    ['p', 'From there, identify the signals that are relevant to the campaign objective.'],
    ['p', `Depending on the campaign and available methodology, those might include audience reach, website activity, branded search, location visitation or [differences between activated and suitable comparison areas](${B('guide-to-dooh-measurement-and-incrementality')}).`],
    ['p', 'A useful progression is:'],
    ['p', '**Delivery → Audience Opportunity → Relevant Signal → Learning**'],
    ['p', 'This does not create perfect attribution.'],
    ['p', `It creates better evidence about what the DOOH activity may have [contributed to the wider campaign](${SITE}/mw-measure).`],
    ['p', 'That distinction matters.'],

    ['h2', 'The Real Challenge Is Connecting the Journey'],
    ['p', 'For many marketing teams, the problem is not a lack of channels.'],
    ['p', 'It is that the channels are managed separately.'],
    ['p', 'Digital audiences may sit in one platform.'],
    ['p', 'Location data may sit somewhere else.'],
    ['p', 'DOOH inventory may involve different media owners.'],
    ['p', 'Activation, delivery information and measurement may each have their own workflow.'],
    ['p', 'The result is that the shopper experiences one brand journey while the marketer manages several disconnected systems.'],
    ['p', 'Moving Walls approaches this as a connected physical-media problem.'],
    ['p', `Its [European platform](${SITE}/locations/europe) brings audience- and location-led planning, inventory access, direct and programmatic activation and campaign measurement into a more connected workflow. Moving Walls also describes its wider architecture as an agnostic operating layer designed to work with existing CMS, DSP and data environments rather than requiring marketers or media owners to replace their current technology stacks.`],
    ['p', 'For advertisers and agencies, the objective is not simply to add another screen to the media plan.'],
    ['p', 'It is to connect the decisions around that screen to the wider campaign.'],

    ['h2', 'Christmas Ends. The Learning Should Not.'],
    ['p', 'There is another reason to think about the holiday shopper journey now.'],
    ['p', `December campaigns can provide useful inputs for [2027 planning](${B('holiday-rush-2027-dooh-europe-retail-media')}).`],
    ['p', 'Which physical environments created relevant audience opportunities?'],
    ['p', 'Where did DOOH complement existing digital activity?'],
    ['p', 'Which locations deserved more investment?'],
    ['p', 'Which creative moments worked operationally?'],
    ['p', 'Was direct, programmatic or hybrid activation more appropriate?'],
    ['p', 'Which measurement signals were actually useful?'],
    ['p', 'Those learnings can help marketers make better decisions when January sales begin — and when the next campaign brief arrives.'],
    ['p', 'Because the real opportunity is not simply to run a Christmas DOOH campaign.'],
    ['p', 'It is to understand how digital discovery and physical-world media can work together throughout the shopper journey.'],

    ['h2', 'From Search to Store — and Back Again'],
    ['p', 'The European holiday shopper is increasingly digital.'],
    ['p', 'But they are not exclusively digital.'],
    ['p', 'They search, scroll, compare, travel, browse, visit stores and move between online and offline environments throughout the season.'],
    ['p', 'Media strategy needs to recognise that reality.'],
    ['p', 'DOOH can help brands extend digital campaigns into the places shoppers move through — from transport hubs and high streets to retail districts and stores — while keeping audience, location, activation and measurement connected.'],
    ['p', 'So as Christmas approaches and January planning begins, the question is not simply:'],
    ['p', '“Where should we place our next ad?”'],
    ['p', 'It is:'],
    ['p', '“How do we stay relevant as the shopper moves from digital discovery into the physical world?”'],
    ['p', 'For DOOH, that is where the opportunity begins.'],
    ['h3', 'Planning Your Next European DOOH Campaign?'],
    ['p', 'Explore how Moving Walls can help connect audience intelligence, location, activation and measurement across your European media strategy.'],
    ['cta', 'Explore OOH in Europe', '/locations/europe'],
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
