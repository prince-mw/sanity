// Creates a DRAFT thought-leadership post (19 Nov 2026) by Shamin Logan, publish after Dg checks it:
//   "You Can't Grow What You Can't Measure" -> /blog/you-cant-grow-what-you-cant-measure
// Source: Dg's .docx export of the Google Doc. Copy is verbatim; the byline line at the top is dropped (the author box shows it).
// The doc's only image (title banner, at the end of the doc) is the featured image. No end CTA (Dg's choice).
// Added: source links for the OAAA x Kochava study and WOO Guidelines 2.0 (both verified 19 Nov 2026), light internal links.
// Usage: node scripts/seed-blog-you-cant-grow-measure.mjs <path to you-cant-grow-what-you-cant-measure.webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const AUTHOR = '554ec5bd-cb0d-4272-8812-c9a6ec276ea7' // Shamin Logan
const CATS = ['4WosXPXvlMgq3tPqrVg9uT', '05fd385f-14a8-4108-98ab-cdfaa1669eb3'] // Thought Leadership, Measuring OOH Effectiveness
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
      children.push({ _key: k(), _type: 'span', marks: [key], text: link[1] })
    } else if (bold) children.push({ _key: k(), _type: 'span', marks: ['strong'], text: bold[1] })
    else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text) => ({ _key: k(), _type: 'block', style, ...spans(text) })

const P = {
  slug: 'you-cant-grow-what-you-cant-measure',
  title: 'You Can’t Grow What You Can’t Measure',
  alt: 'You Can’t Grow What You Can’t Measure: a billboard showing growth, surrounded by reach, impact, conversions and ROI icons',
  seo: [
    "You Can't Grow What You Can't Measure: OOH Measurement",
    'OOH reports show delivery, not impact. Why leaders should set outcomes before launch and use connected measurement to show what OOH adds.',
  ],
  content: [
    ['p', `We have become very good at reporting what media delivers: [impressions, estimated reach and visibility](${SITE}/blog/ooh-measurement-made-simple-decode-dooh-campaign-data). But when someone asks what that activity contributed to the business, the answer is not always clear.`],
    ['p', 'From the client side, I have seen campaigns presented, audiences discussed and recommendations made. The harder part is knowing whether they worked.'],
    ['p', 'That matters when you are responsible for the budget. Approving an investment is one thing; explaining its contribution and why it deserves further funding is another. We may not have every answer before investing, but we should know what we are trying to achieve and how we will evaluate it.'],

    ['h2', 'The problem with assuming we know'],
    ['p', 'We can become attached to our recommendations. When a campaign performs well, we credit the creative. When sales improve, we point to the media. When a familiar channel delivers expected reach, we take comfort in the numbers.'],
    ['p', 'Instinct has a place in marketing. The problem begins when we treat it as evidence. Leaders must be willing to examine their decisions, not simply defend them.'],
    ['p', 'That conversation should start before a campaign goes live. Brands, agencies and commercial teams need to agree on what success looks like. Two questions are worth asking. Before investing: “What would make us confident enough to invest?” Afterwards: “Knowing what we know now, would we make the same investment again?”'],
    ['p', 'I would rather have an uncomfortable conversation supported by evidence than a convincing presentation that leaves the important questions unanswered.'],

    ['h2', 'OOH has a bigger story to tell'],
    ['p', 'Out of home has a relationship with the real world. A billboard on a commuter route or a screen in a shopping mall places brands where people live, travel and make decisions. That physical presence can build familiarity, create visibility and reach people beyond their digital feeds.'],
    ['p', `Yet OOH is often evaluated through [estimated impressions, audience figures and proof of delivery](${SITE}/blog/ooh-measurement-credibility-pricing-power). These measures are useful, but incomplete. The industry still needs to address fragmented data, inconsistent methodologies and the difficulty of comparing results.`],
    ['p', `OOH should not imitate digital or be exempt from scrutiny. Its role in the wider media plan needs to be understood. Does it reach people other channels miss? Does it add to [brand consideration](${SITE}/blog/how-brand-lift-studies-are-reshaping-ooh-measurement) or contribute to [store visits](${SITE}/blog/connecting-the-world-of-online-to-offline)?`],
    ['p', '[A May 2026 study by the Out of Home Advertising Association of America and Kochava](https://oaaa.org/news/ooh-delivers-2x-the-performance-lift-of-tv-new-oaaa-and-kochava-study-finds/) examined hundreds of campaigns across seven industry verticals. It reported median lifts of 20% in in-person outcomes and 14% in digital outcomes for campaigns using OOH. Results will vary by market and objective, but the findings reinforce the need to measure what people do, not simply how many may have seen an advertisement.'],
    ['p', `Consumers do not follow the neat journeys we sometimes draw in presentations. Understanding OOH’s contribution means looking at the wider picture and not confusing [correlation with causation](${SITE}/blog/guide-to-dooh-measurement-and-incrementality).`],

    ['h2', 'The next measurement conversation is connected'],
    ['p', 'People experience media across channels. They may see a billboard, encounter a brand on their phone and buy in a store. Understanding that journey means looking beyond individual channel reports.'],
    ['p', `[Connected media measurement](${SITE}/mw-measure) can help advertisers understand audience overlap, additional reach and how channels work together. [Mobility intelligence](${SITE}/mw-science) and reliable audience data can provide a fuller view of OOH’s contribution.`],
    ['p', 'In June 2026, the World Out of Home Organization introduced the second edition of its [Global OOH Audience Measurement Guidelines](https://worldooh.org/audience-measurement-guidelines-2026), with contributions from 22 national measurement bodies across five continents. Consistency in digital OOH, mobility data and audience modelling is important. The test is whether advertisers, agencies and media owners can apply the guidelines.'],
    ['p', 'More data does not automatically mean better answers. We need to know where it comes from and what conclusions it can support. A dashboard is useful only when it helps someone make a better decision.'],

    ['h2', 'Measurement is a leadership responsibility'],
    ['p', 'Analysts, researchers and technology partners have a role, but leaders must own the questions. Brands need clear objectives, agencies sound recommendations, media owners transparent delivery information and measurement partners understandable methods.'],
    ['p', `Define outcomes before the campaign, not after results arrive. We do not need more charts for reporting’s sake. We need [evidence showing where investment works](${SITE}/blog/from-impressions-to-impact-how-moving-walls-transforms-ooh-measurement) and what should change.`],

    ['h2', 'Growth requires the courage to question'],
    ['p', 'Marketing will never be an exact science. Markets change and decisions are made with imperfect information. Experience and judgement matter, but should make us better at asking questions, not defending old habits.'],
    ['p', 'For OOH, this is an opportunity to demonstrate its contribution: the reach it adds and its role in influencing behaviour. Stronger measurement gives advertisers better grounds to understand and invest in the medium.'],
    ['p', 'Measurement is not about proving we were right. It is about understanding what happened and making the next decision better. You cannot grow what you cannot measure. Leadership means letting evidence change your mind.'],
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
  content: P.content.map(([type, text]) => block(type === 'p' ? 'normal' : type, text)),
  seo: { _type: 'seo', metaTitle: P.seo[0], metaDescription: P.seo[1], enableKeywords: false, noIndex: false, ogImage: featured },
})
console.log(`Draft created: /blog/${P.slug} (SEO ${t}px/${d}px)`)
