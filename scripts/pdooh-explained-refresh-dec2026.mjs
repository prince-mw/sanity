// Programmatic DOOH Explained refresh (Dg, 2026-12-08). Sanity-only.
// Writes a DRAFT (drafts.<id>) of /blog/programmatic-dooh-explained: expanded guide (how it works, buying routes,
// vs direct, cost, targeting, how to start, FAQs) + new SEO title/description. Keeps existing images, the Lancôme
// story and existing links. Nothing goes live until the draft is published (in Studio, or with --publish).
// Run: node --env-file=.env.local scripts/pdooh-explained-refresh-dec2026.mjs [--dry] [--publish]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const DRY = process.argv.includes('--dry')
const PUBLISH = process.argv.includes('--publish')
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_TOKEN, useCdn: false })
const key = () => randomBytes(6).toString('hex')
const ID = 'dsdzDBKQU3TOwM9o6kiQi1'
const MW = 'https://www.movingwalls.com'

// parts: 'text' | ['b', 'bold'] | ['a', 'text', href] | ['ba', 'bold link', href]
function block(parts, extra = {}) {
  const markDefs = []
  const children = parts.map((p) => {
    if (typeof p === 'string') return { _type: 'span', _key: key(), marks: [], text: p }
    if (p[0] === 'b') return { _type: 'span', _key: key(), marks: ['strong'], text: p[1] }
    const k = key()
    markDefs.push({ _type: 'link', _key: k, href: p[2] })
    return { _type: 'span', _key: key(), marks: p[0] === 'ba' ? ['strong', k] : [k], text: p[1] }
  })
  return { _type: 'block', _key: key(), style: 'normal', markDefs, children, ...extra }
}
const p = (...parts) => block(parts)
const h2 = (t) => block([t], { style: 'h2' })
const h3 = (t) => block([t], { style: 'h3' })
const li = (...parts) => block(parts, { listItem: 'bullet', level: 1 })
const num = (...parts) => block(parts, { listItem: 'number', level: 1 })
const table = (headers, rows) => ({ _type: 'tableBlock', _key: key(), bordered: true, design: 'classic', striped: true, headers, rows: rows.map((cells) => ({ _type: 'tableRow', _key: key(), cells })) })
const faqs = (items) => ({ _type: 'accordionBlock', _key: key(), allowMultiple: false, items: items.map(([question, answer]) => ({ _type: 'accordionItem', _key: key(), question, answer })) })
const cta = (text, url) => ({ _type: 'ctaButton', _key: key(), alignment: 'center', openInNewTab: false, style: 'primary', text, url })

const pub = await client.getDocument(ID)
if (!pub) throw new Error('published post not found')
const img = Object.fromEntries(pub.content.filter((b) => b._type === 'image').map((b) => [b.alt, b]))
for (const a of ['why-more-brands-are-going-programmatic', 'the-technology-behind-pdooh', 'dooh-measurement-tool', 'lancome-drives-awareness-for-cny-limited-edition-product'])
  if (!img[a]) throw new Error('missing image ' + a)

const content = [
  p('Programmatic DOOH (pDOOH) is the automated buying and selling of digital out-of-home advertising: ads on digital billboards, transit screens, mall displays and other public screens, bought through software instead of manual bookings. Advertisers set their audience, budget and rules in a demand-side platform (DSP), media owners make their screens available through a supply-side platform (SSP), and ads play only when the conditions you choose are met.'),
  p('This guide explains how programmatic DOOH advertising works, the ways to buy it, how it compares with direct buying, what it costs and how to measure results.'),
  p(['b', 'Key takeaways:']),
  li('Programmatic DOOH automates the buying of digital out-of-home screens with data-driven targeting and real-time control.'),
  li('You can buy it through programmatic guaranteed deals, private marketplaces or open auctions, and combine it with direct bookings.'),
  li('It is usually priced per thousand impressions (CPM), so you pay for the audience delivered rather than a fixed slot.'),
  li('Success depends on context-aware creative and measurement that matches your digital KPIs.'),
  li('Lancôme’s campaign with Moving Walls shows how data and design turn outdoor media into a performance channel.'),

  h2('What Is Programmatic DOOH?'),
  p('Programmatic DOOH refers to the automated buying and selling of ', ['a', 'digital advertising space on public screens', `${MW}/blog/unlocking-the-potential-of-digital-interactive-screens-in-outdoor-advertising`], ', such as digital billboards, transit displays, and screens in malls, airports or office buildings.'),
  p('Rather than booking media deals manually weeks in advance, marketers use audience data and targeting rules to serve ads based on:'),
  li('Location'),
  li('Time of day'),
  li('Audience demographics and behavior'),
  li('Weather or other contextual signals'),
  p('It combines the scale and impact of outdoor advertising with the flexibility of digital marketing. Traditional DOOH means digital screens booked directly with a media owner; programmatic DOOH is a way of buying those same screens through automated platforms.'),

  h2('How Programmatic DOOH Works'),
  p('A programmatic DOOH campaign usually runs in six steps:'),
  num(['b', 'Define the audience and goal: '], 'decide who you want to reach, where, when and what the campaign should achieve, from awareness to store visits.'),
  num(['b', 'Set up the campaign in a DSP: '], 'the advertiser or agency chooses screens, audience segments, schedules, budget and the price they are willing to pay.'),
  num(['b', 'Media owners offer screens through an SSP: '], 'the supply-side platform makes each screen’s available ad plays, audience estimates and prices visible to buyers.'),
  num(['b', 'The deal is matched: '], 'through a fixed deal or an auction, the platforms agree which ad plays on which screen and at what price.'),
  num(['b', 'The ad plays: '], 'the screen’s content management system shows the creative, and proof-of-play data confirms it ran.'),
  num(['b', 'Results are reported: '], 'impressions, audience reach and outcomes such as footfall or site visits are tracked, so the campaign can be adjusted while it is live.'),
  img['the-technology-behind-pdooh'],
  h3('The technology behind programmatic DOOH'),
  p('Several platforms work together to make pDOOH possible:'),
  li(['b', 'Demand-side platform (DSP): '], 'lets advertisers buy screens across many media owners in one place, using data, budget and objectives. ', ['a', 'MW Activate', `${MW}/mw-activate`], ' is Moving Walls’ DSP for planning and running DOOH campaigns.'),
  li(['b', 'Supply-side platform (SSP): '], 'lets media owners package their screens and sell them to many buyers. Read more in our ', ['a', 'introduction to supply-side platforms', `${MW}/blog/an-introduction-to-supply-side-platform-ssp`], '.'),
  li(['b', 'Ad exchange or marketplace: '], 'where buyers and sellers meet and deals are agreed, such as ', ['a', 'MW Market', `${MW}/mw-market`], '.'),
  li(['b', 'Data management platform (DMP): '], 'gathers and organises audience and location data so campaigns can be targeted and measured.'),
  li(['b', 'Content management system (CMS): '], 'the media owner’s software that schedules and plays ads on each screen and reports proof of play.'),

  h2('Ways to Buy Programmatic DOOH'),
  p('Programmatic does not only mean real-time auctions. Most DOOH campaigns use one of three buying routes:'),
  table(['Buying route', 'How it works', 'Best for'], [
    ['Programmatic guaranteed', 'A fixed price and a guaranteed number of impressions on agreed screens, delivered through the platforms', 'Brands that need certainty on key sites and dates'],
    ['Private marketplace (PMP)', 'An invitation-only auction or fixed-price deal between selected buyers and a media owner', 'Premium screens with more flexibility than a fixed booking'],
    ['Open auction (real-time bidding)', 'Screens are offered to any approved buyer and the highest bid wins each ad play', 'Wide reach and flexible budgets across many screens'],
  ]),
  p('Many DOOH markets still trade mostly through programmatic guaranteed and private marketplace deals, so it is worth checking which routes are available for the screens you want.'),

  h2('Programmatic DOOH vs Direct Buying'),
  p('Programmatic and direct buying are not competing choices. Many campaigns combine a few directly booked landmark sites with programmatic screens for reach and flexibility. The main differences:'),
  table(['', 'Direct buying', 'Programmatic DOOH'], [
    ['How you book', 'Negotiate with each media owner', 'Buy across many media owners from one platform'],
    ['Lead time', 'Usually weeks in advance', 'Campaigns can launch within days'],
    ['Pricing', 'Fixed price per slot, week or package', 'Usually CPM: you pay per thousand impressions'],
    ['Targeting', 'Chosen sites and fixed schedules', 'Audience, time, location and live-data triggers'],
    ['Changes', 'Limited once booked', 'Pause, adjust or move budget while live'],
    ['Best for', 'Landmark sites, long-term presence, special builds', 'Audience reach, tactical bursts, performance goals'],
  ]),
  p('For a deeper comparison, read ', ['a', 'programmatic DOOH vs direct buying in Europe', `${MW}/blog/programmatic-dooh-vs-direct-buying-in-europe-which-fits`], '.'),

  h2('How Much Does Programmatic DOOH Cost?'),
  p('Programmatic DOOH is usually priced on a CPM basis: the cost per thousand impressions. An impression is counted from the number of people estimated to see each ad play, not just the number of times the ad runs.'),
  p('The CPM you pay depends on:'),
  li(['b', 'Location and format: '], 'large screens on busy roads, airports and premium malls cost more than smaller neighborhood screens.'),
  li(['b', 'Audience and targeting: '], 'narrower audiences and peak times raise the price per impression.'),
  li(['b', 'Buying route: '], 'guaranteed deals usually cost more than open auction inventory.'),
  li(['b', 'Market: '], 'prices vary a lot between countries and cities.'),
  p('Because you pay for impressions delivered, there are usually no large fixed minimums, which makes programmatic DOOH easier to test with a smaller budget and scale up when it works.'),

  h2('Why More Brands Are Going Programmatic'),
  img['why-more-brands-are-going-programmatic'],
  p('According to the Interactive Advertising Bureau (IAB) forecasts, DOOH is projected to account for ', ['a', '75% of the total OOH market', 'https://www.iabuk.com/compass/dooh'], ' while programmatic OOH is set to capture 16% of all OOH ad spend by 2027. It brings benefits that traditional OOH buying cannot match:'),
  li(['b', 'Flexibility: '], 'launch, pause or change your campaign in real time, with no long lead times or locked-in buys.'),
  li(['b', 'Targeting: '], 'show your ad only when certain conditions are met, such as specific times, locations, audience types or weather.'),
  li(['b', 'Smarter spend: '], 'pay for the impressions that matter instead of fixed slots.'),
  li(['b', 'Speed: '], 'automation saves time across planning, execution and reporting.'),
  li(['b', 'Data-driven insights: '], 'live performance tracking that matches your digital KPIs.'),
  li(['b', 'Omnichannel integration: '], 'align pDOOH with mobile, social and display campaigns, and retarget audiences on mobile after they have seen your outdoor ads.'),
  p('Read more about ', ['a', 'the benefits of programmatic DOOH', `${MW}/blog/what-are-the-benefits-of-programmatic-dooh`], '.'),

  h2('Targeting and Triggers in Programmatic DOOH'),
  p('Programmatic DOOH lets you decide when an ad should play, not just where:'),
  li(['b', 'Location: '], 'choose screens near stores, venues or areas where your audience lives, works or shops.'),
  li(['b', 'Time of day (dayparting): '], 'run coffee ads in the morning commute and food delivery ads in the evening.'),
  li(['b', 'Audience: '], 'use mobility and audience data to pick screens and times where your target audience is most present.'),
  li(['b', 'Live data triggers: '], 'switch creative based on weather, traffic, sports scores or stock levels.'),
  li(['b', 'Mobile retargeting: '], 'reach people on their phones after they have passed your screens.'),

  h2('Creative Tips for pDOOH'),
  p('Outdoor ads need to be simple, bold and quick to grasp, because viewers typically have just a few seconds.'),
  li('Use large fonts and minimal text.'),
  li('Keep your branding visible at all times.'),
  li('Tailor creatives to the environment (time of day, weather or location).'),
  li('Add ', ['a', 'QR codes', `${MW}/blog/a-single-code-makes-all-the-difference`], ' or hashtags to drive engagement and track results.'),
  li('Avoid force-fitting TV or print creatives into OOH: design for the screen size and viewing distance.'),

  h2('Measuring What Matters'),
  img['dooh-measurement-tool'],
  p('The biggest advantage of pDOOH is accountability. With real-time data, you can:'),
  li('Prove ROI through foot traffic, scans and conversions.'),
  li('Adjust campaigns on the fly based on what is working.'),
  li('Align OOH metrics with your digital dashboard.'),
  li('Compare pre-campaign estimates with post-campaign results.'),
  p('Tools like ', ['a', 'MW Measure', `${MW}/mw-measure`], ' verify delivery and report audience reach, so outdoor results can sit alongside your other digital channels.'),

  h2('Real Results: A Lancôme Success Story'),
  img['lancome-drives-awareness-for-cny-limited-edition-product'],
  p('Luxury beauty brand Lancôme launched a programmatic campaign in partnership with Moving Walls to promote its limited-edition serum during Chinese New Year. Lancôme planned the campaign by:'),
  li('Targeting high-footfall malls in premium neighborhoods.'),
  li('Running ads during peak visitation windows.'),
  li('Using real-time footfall and audience data to optimize screen selection.'),
  p('The result?'),
  li('107% higher impressions than pre-campaign estimates.'),
  li('105% better audience match.'),
  li('78% of viewers were repeat mall visitors, right in the brand’s target zone.'),
  p('The outcome: strong visibility and high alignment with premium skincare buyers, all trackable, verifiable and repeatable.'),

  h2('How to Start Your First Programmatic DOOH Campaign'),
  num(['b', 'Set one clear goal: '], 'awareness, store visits, app installs or sales.'),
  num(['b', 'Define your audience and markets: '], 'who you want to reach and in which cities or areas.'),
  num(['b', 'Choose your buying route: '], 'guaranteed deals for key sites, private marketplace or open auction for reach.'),
  num(['b', 'Prepare screen-ready creative: '], 'in the right sizes, with variations for different times or triggers.'),
  num(['b', 'Agree how you will measure success: '], 'before launch, so you can compare results with your estimates.'),
  p('Moving Walls helps brands and agencies ', ['a', 'plan', `${MW}/mw-planner`], ', activate and ', ['a', 'measure', `${MW}/mw-measure`], ' programmatic DOOH campaigns across markets, whether it is your first outdoor campaign or part of a wider media mix.'),
  cta('Plan a Programmatic DOOH Campaign', `${MW}/contact`),

  h2('Programmatic DOOH FAQs'),
  faqs([
    ['What is programmatic DOOH?', 'Programmatic DOOH (pDOOH) is the automated buying and selling of digital out-of-home advertising, such as digital billboards, transit screens and mall displays. Advertisers buy screens through a demand-side platform (DSP) using audience, location and time targeting, and media owners sell them through a supply-side platform (SSP).'],
    ['What is the difference between DOOH and programmatic DOOH?', 'DOOH is the media: digital out-of-home screens. Programmatic DOOH is a way of buying those screens through automated platforms instead of booking them directly with each media owner. The same screen can often be bought either way.'],
    ['How much does programmatic DOOH cost?', 'Programmatic DOOH is usually priced per thousand impressions (CPM). The price depends on the location, format, audience, time of day, market and buying route. Because you pay for impressions delivered, you can start with a smaller budget and scale up.'],
    ['How do you buy programmatic DOOH?', 'You can buy programmatic DOOH through a DSP that offers DOOH inventory, using programmatic guaranteed deals, private marketplace deals or open auctions. Moving Walls helps brands and agencies plan, buy and measure programmatic DOOH campaigns across markets.'],
    ['Is programmatic DOOH the same as real-time bidding?', 'Not always. Real-time bidding (open auction) is one way to buy programmatic DOOH, but many campaigns use programmatic guaranteed or private marketplace deals, which fix the price or the screens in advance while still using automated platforms.'],
    ['How do you measure programmatic DOOH campaigns?', 'Campaigns are measured with proof-of-play and impression data, audience reach, and outcome metrics such as footfall to stores, website visits, app installs, QR code scans or brand lift studies, depending on the campaign goal.'],
  ]),
]

const draft = {
  ...pub,
  _id: `drafts.${ID}`,
  title: 'Programmatic DOOH Explained: How Programmatic Digital Out-of-Home Advertising Works',
  seo: {
    ...pub.seo,
    metaTitle: 'Programmatic DOOH Advertising Explained: How pDOOH Works',
    metaDescription: 'Programmatic DOOH (pDOOH) automates buying digital billboards and screens. See how it works, ways to buy, what it costs and how to measure results.',
  },
  content,
}
delete draft._rev
delete draft._createdAt
delete draft._updatedAt

const words = content.flatMap((b) => (b._type === 'block' ? b.children.map((c) => c.text) : b._type === 'tableBlock' ? [...b.headers, ...b.rows.flatMap((r) => r.cells)] : b._type === 'accordionBlock' ? b.items.flatMap((i) => [i.question, i.answer]) : [])).join(' ').split(/\s+/).length
console.log('blocks', content.length, '| words ~', words, '| H2s', content.filter((b) => b.style === 'h2').length)
if (DRY) { console.log('DRY RUN'); process.exit(0) }
mkdirSync('scripts/backups', { recursive: true })
writeFileSync(`scripts/backups/pdooh-explained-refresh-${Date.now()}.json`, JSON.stringify(pub, null, 1))
await client.createOrReplace(draft)
console.log('draft written:', draft._id)
if (PUBLISH) {
  const { _id, ...body } = draft
  await client.transaction().createOrReplace({ ...body, _id: ID }).delete(draft._id).commit()
  console.log('published', ID)
}
