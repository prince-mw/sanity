// Creates a DRAFT Dallas market page under the United States page (25 Nov 2026):
//   /locations/united-states/dallas — from the "Dallas" tab of the "US Market - Hyperlocal landing page" Google Doc
//   (approved by Safwaan 23 Nov 2026). Same look as the other US market pages (helpers copied from seed-united-states.mjs).
// Per Dg, extras added to the doc copy: a "Dallas–Fort Worth at a Glance" stats strip (Census 2024 metro population,
// ACI 2024 DFW Airport passengers, 2020 Census Hispanic share), a "Key Areas" section, one sentence on DFW's
// multicultural audiences (Safwaan's note on the US pages) and the US AHA case study. Card blurb and SEO written here.
// Hero: CC0 Wikimedia Commons "Dallas at dusk.jpg".
// Usage: node scripts/seed-dallas.mjs <path to dusk.jpg>
import sharp from 'sharp'
import fs from 'fs'
import { createClient } from '@sanity/client'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const US_ID = 'location-united-states'
const GERMANY = 'b1de0415-56cf-4916-8914-9de17f0d3173'
const americas = await c.fetch('*[_type=="location" && slug.current=="americas"][0]{contactFormUrl}')
const FORM = americas.contactFormUrl // AmericasContact
const de = await c.getDocument(GERMANY)
const deEmbed = de.sections.find((s) => s._type === 'customEmbed')
const logos = de.sections.find((s) => s._type === 'logoCarousel')
const k = () => Math.random().toString(36).slice(2, 14)

// Germany section CSS, renamed to a new class prefix
const styleOf = (name, cls) => {
  const m = deEmbed.code.match(new RegExp(`<section class="mw-de-${name}">\\s*(<style>[\\s\\S]*?</style>)`))
  if (!m) throw new Error('No Germany style for ' + name)
  return m[1].replace(new RegExp(`mw-de-${name}`, 'g'), cls)
}
const addCss = (style, css) => style.replace(/<\/style>$/, `${css}\n  </style>`)

const ICON = {
  pin: '<path d="M12 21s7-7.58 7-12a7 7 0 1 0-14 0c0 4.42 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  nodes: '<circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="12" cy="18" r="2.4"/><line x1="8" y1="7.5" x2="10.5" y2="16"/><line x1="16" y1="7.5" x2="13.5" y2="16"/><line x1="8.5" y1="6" x2="15.5" y2="6"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>',
  bars: '<line x1="4" y1="20" x2="4" y2="13"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="20" y1="20" x2="20" y2="15"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/>',
  check: '<circle cx="12" cy="12" r="9"/><polyline points="8 12.5 11 15.5 16 9.5"/>',
  search: '<circle cx="10" cy="10" r="6"/><line x1="21" y1="21" x2="15" y2="15"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15 20c0-2.5 1.5-4.5 4-5"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  plane: '<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  train: '<rect x="5" y="4" width="14" height="13" rx="3"/><line x1="5" y1="10" x2="19" y2="10"/><circle cx="9" cy="14.5" r="1.2"/><circle cx="15" cy="14.5" r="1.2"/><path d="M8 20l-2 2"/><path d="M16 20l2 2"/>',
  road: '<path d="M8 3 4 21"/><path d="M16 3l4 18"/><line x1="12" y1="5" x2="12" y2="8"/><line x1="12" y1="11" x2="12" y2="14"/><line x1="12" y1="17" x2="12" y2="20"/>',
  bag: '<path d="M6 8V6a6 6 0 0 1 12 0v2"/><rect x="3" y="8" width="18" height="13" rx="2"/><line x1="3" y1="13" x2="21" y2="13"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  star: '<polygon points="12 2 15 9 22 9.5 16.5 14 18 21 12 17 6 21 7.5 14 2 9.5 9 9"/>',
  city: '<rect x="3" y="10" width="5" height="11"/><rect x="10" y="6" width="5" height="15"/><rect x="17" y="13" width="4" height="8"/><line x1="2" y1="21" x2="22" y2="21"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3.3" y1="12" x2="20.7" y2="12"/>',
  wave: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M12 3v5"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16 8a5 5 0 0 1 0 8"/>',
}
// Card icon picked from the card title
const ICON_RULES = [
  [/airport|travell|lax|o’hare/i, 'plane'], [/transit|subway|rail|commut/i, 'train'], [/freeway|road|corridor/i, 'road'],
  [/coast|shore|santa monica|gulf|waterfront/i, 'wave'], [/retail|shopping|shopper|soho|fashion/i, 'bag'],
  [/digital|billboard|screen|display|static/i, 'screen'], [/street furniture/i, 'pin'],
  [/tourism|visitor|entertainment|hollywood|event|times square|culture|creativ/i, 'star'],
  [/business|corporate|financ|professional|b2b|technology/i, 'briefcase'], [/america|expansion|regional|beyond|market entry|multi/i, 'globe'],
  [/measure|evaluat|insight/i, 'bars'], [/consumer|audience|communit|commuter/i, 'users'], [/programmatic|activat/i, 'bolt'],
  [/launch|promotion|awareness|reinforce/i, 'megaphone'], [/intelligence|planning/i, 'target'],
]
const iconFor = (title) => (ICON_RULES.find(([re]) => re.test(title)) || [null, 'city'])[1]
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
const LINK = (href, text) => `<a href="${href}" style="color:#2F5FE0;font-weight:600;text-decoration:none">${text}</a>`

// A plain Zoho link opens the site's shared form popup (with referrer/UTM tagging); other links navigate
const btn = (cls, text, href = FORM) => `
    <div class="${cls}__cta">
      <a class="${cls}__btn" href="${href}">${text} ${ARROW}</a>
    </div>`
const outlineBtns = (cls, items) => `
    <div class="${cls}__cta" style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">
      ${items.map(([t, h]) => `<a class="${cls}__btn ${cls}__btn--ghost" href="${h}">${t} ${ARROW}</a>`).join('\n      ')}
    </div>`
const intro = (cls, d) => `
    <div class="${cls}__intro">${d.eyebrow ? `\n      <span class="${cls}__eyebrow">${d.eyebrow}</span>` : ''}
      <h2 class="${cls}__title">${d.title}</h2>${(d.leads || []).map((t) => `\n      <p class="${cls}__lead" style="margin-top:12px">${t}</p>`).join('')}
    </div>`
const note = (t) => (t ? `\n    <p style="max-width:860px;margin:28px auto 0;text-align:center;font-size:13.5px;line-height:1.6;color:#5B6472;font-style:italic">${t}</p>` : '')
const bgCss = (cls, bg) => (bg ? `\n    .${cls}{ background:${bg} !important; }` : '')

// Numbered steps (Germany "prog" styling); columns follow the number of steps
const steps = (p, alias, d) => {
  const cls = `mw-${p}-${alias}`
  const n = d.steps.length
  const st = addCss(styleOf('prog', cls), `    @media (min-width:901px){ .${cls}__steps{ grid-template-columns:repeat(${Math.min(n, 4)},1fr) !important; } }${bgCss(cls, d.bg)}
    .custom-embed .${cls}__btn--ghost{ background:#fff !important; color:#2F5FE0 !important; border:1.5px solid #2F5FE0; }
    .custom-embed .${cls}__btn--ghost:hover{ background:#2F5FE0 !important; color:#fff !important; }`)
  return `<section class="${cls}">
  ${st}
  <div class="${cls}__container">${intro(cls, d)}
    <ol class="${cls}__steps">${d.steps.map(([icon, h, t], i) => `
      <li class="${cls}__step">
        <div class="${cls}__icon-wrap">
          <span class="${cls}__icon" aria-hidden="true">${svg(icon)}</span>
          <span class="${cls}__badge">0${i + 1}</span>
        </div>
        <h3>${h}</h3>
        <p>${t}</p>
      </li>`).join('')}
    </ol>${d.links ? outlineBtns(cls, d.links) : d.cta ? btn(cls, d.cta, d.ctaHref) : ''}
  </div>
</section>`
}
// Cards (Germany "cap" styling, as plain cards); optional small label per card
const cards = (p, alias, d) => {
  const cls = `mw-${p}-${alias}`
  const st = addCss(styleOf('cap', cls), `    .custom-embed .${cls}__card{ cursor:default; border-top:3px solid #2F5FE0 !important; }
    .${cls}__ico{ width:44px; height:44px; border-radius:12px; background:#EAF0FE; color:#2F5FE0; display:flex; align-items:center; justify-content:center; margin-bottom:16px; }
    .${cls}__ico svg{ width:22px; height:22px; }
    .${cls}__grid{ display:flex !important; flex-wrap:wrap; justify-content:center; align-items:stretch !important; gap:22px !important; }
    .${cls}__grid > .${cls}__card{ align-self:stretch !important; height:auto !important; }
    .${cls}__grid > .${cls}__card{ flex:0 1 calc((100% - ${((d.cols || 3) - 1) * 22}px) / ${d.cols || 3}); min-width:0; }
    @media (max-width:900px){ .${cls}__grid > .${cls}__card{ flex-basis:calc((100% - 22px) / 2); } }
    @media (max-width:600px){ .${cls}__grid > .${cls}__card{ flex-basis:100%; } }${bgCss(cls, d.bg)}`)
  return `<section class="${cls}">
  ${st}
  <div class="${cls}__container">${intro(cls, d)}
    <div class="${cls}__grid">${d.cards.map(([label, h, t]) => `
      <div class="${cls}__card">
        <span class="${cls}__ico" aria-hidden="true">${svg(iconFor(h.replace(/<[^>]+>/g, '')))}</span>${label ? `\n        <span class="${cls}__name">${label}</span>` : ''}
        <h3>${h}</h3>
        <p>${t}</p>
      </div>`).join('')}
    </div>${note(d.note)}${d.cta ? btn(cls, d.cta, d.ctaHref) : ''}
  </div>
</section>`
}
// Text section (Germany "final" styling: centred heading, paragraphs, optional button)
const prose = (p, alias, d) => {
  const cls = `mw-${p}-${alias}`
  const st = addCss(styleOf('final', cls), `    .${cls}__container{ max-width:860px !important; }
    .custom-embed .${cls}__lead{ margin:0 0 16px !important; }
    .${cls}__lead:last-of-type{ margin-bottom:${d.cta ? '32px' : '0'} !important; }${bgCss(cls, d.bg)}`)
  return `<section class="${cls}">
  ${st}
  <div class="${cls}__container">${d.eyebrow ? `\n    <p style="margin:0 0 10px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#2F5FE0">${d.eyebrow}</p>` : ''}
    <h2 class="${cls}__title">${d.title}</h2>
    ${d.leads.map((t) => `<p class="${cls}__lead">${t}</p>`).join('\n    ')}${d.cta ? `
    <a class="${cls}__btn" href="${d.ctaHref || FORM}">${d.cta} ${ARROW}</a>` : ''}
  </div>
</section>`
}
// Stat tiles (own small style, Germany colour tokens) with intro text
const stats = (p, alias, d) => {
  const cls = `mw-${p}-${alias}`
  return `<section class="${cls}">
  <style>
    .${cls}{ background:${d.bg || '#F6F8FC'}; padding:clamp(56px,8vw,96px) 24px; box-sizing:border-box; }
    .${cls} *{ box-sizing:border-box; }
    .${cls}__container{ max-width:1160px; margin:0 auto; }
    .${cls}__intro{ max-width:760px; margin:0 auto 44px; text-align:center; }
    .custom-embed .${cls}__title{ font-size:clamp(28px,4vw,38px); font-weight:800; line-height:1.15; color:#101828 !important; margin:0 0 14px; }
    .custom-embed .${cls}__lead{ font-size:16.5px; line-height:1.65; color:#5B6472 !important; margin:0 0 12px; }
    .${cls}__grid{ display:grid; grid-template-columns:repeat(${d.items.length},1fr); gap:20px; }
    .${cls}__stat{ background:#fff; border:1px solid #E2E6ED; border-top:3px solid #2F5FE0; border-radius:16px; padding:28px 22px; text-align:center; box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .custom-embed .${cls}__num{ display:block; font-size:clamp(30px,3.6vw,40px); font-weight:800; color:#12296B !important; line-height:1.1; margin-bottom:8px; }
    .custom-embed .${cls}__label{ display:block; font-size:14px; line-height:1.5; color:#5B6472 !important; }
    @media (max-width:900px){ .${cls}__grid{ grid-template-columns:1fr 1fr; } }
    @media (max-width:520px){ .${cls}__grid{ grid-template-columns:1fr; } }
  </style>
  <div class="${cls}__container">
    <div class="${cls}__intro">
      <h2 class="${cls}__title">${d.title}</h2>${(d.leads || []).map((t) => `\n      <p class="${cls}__lead">${t}</p>`).join('')}
    </div>
    <div class="${cls}__grid">${d.items.map(([n, l]) => `
      <div class="${cls}__stat"><span class="${cls}__num">${n}</span><span class="${cls}__label">${l}</span></div>`).join('')}
    </div>${(d.after || []).map((t) => `\n    <p style="max-width:860px;margin:28px auto 0;text-align:center;font-size:16px;line-height:1.7;color:#5B6472">${t}</p>`).join('')}
  </div>
</section>`
}

// Page composer: tighter section spacing and alternating white / light-grey backgrounds
// (the dark measurement band keeps its own background)
const compose = (p, sections) => {
  const out = sections.map((html, i) => {
    const cls = html.match(/<section class="([^"]+)"/)[1]
    if (cls.endsWith('-measure')) return html
    const bg = i % 2 === 0 ? '#FFFFFF' : '#F6F8FC'
    return html.replace('</style>', `    .${cls}{ background:${bg} !important; }\n  </style>`)
  })
  return `<style>
  .custom-embed section[class^="mw-${p}-"]{ padding-top:clamp(40px,5vw,64px) !important; padding-bottom:clamp(40px,5vw,64px) !important; }
  .custom-embed [class^="mw-${p}-"][class$="__intro"]{ margin-bottom:36px !important; }
  .custom-embed [class^="mw-${p}-"][class$="__cta"]{ margin-top:32px !important; }
  .custom-embed [class^="mw-${p}-"][class$="__stat"]:hover, .custom-embed [class^="mw-${p}-"][class$="__card"]:hover{ transform:translateY(-3px); box-shadow:0 14px 32px rgba(16,24,40,.10); }
</style>
${out.join('\n\n')}`
}

// ---------------- Dallas ----------------
const AHA = 'dsdzDBKQU3TOwM9o6lPThv' // US case study, also on New York / New Jersey
const PHOTO = process.argv[2]
if (!PHOTO) { console.error('Pass the hero photo path'); process.exit(1) }
const p = 'dal'
const code = compose(p, [
  prose(p, 'reach', { title: 'Reach Audiences Across the Dallas–Fort Worth Market', leads: [
    'Dallas offers advertisers access to a varied metropolitan audience, from professionals in commercial districts to shoppers, commuters and visitors across the region.',
    'It is also one of the most diverse markets in the U.S. Around three in ten residents of the Dallas–Fort Worth area are Hispanic or Latino, and the region is home to large and growing Asian communities, including Indian, Vietnamese, Chinese and Korean, so brands can connect with many cultural communities within one market.',
    'However, reaching these audiences effectively requires more than selecting high-visibility locations. Advertisers need to understand how different areas contribute to campaign objectives and how media placements can work together to build consistent exposure.',
    'Moving Walls helps advertisers explore OOH and DOOH opportunities through audience intelligence, location planning and inventory discovery. This supports more informed decisions about where campaigns should run and how media investments can be distributed across relevant locations.',
  ] }),
  stats(p, 'glance', { title: 'Dallas–Fort Worth at a Glance', leads: ['A fast-growing metropolitan market with one of the world’s busiest airports and a highly diverse population.'], items: [
    ['8.34M', 'Residents in the Dallas–Fort Worth metro area (2024)'],
    ['87.8M', 'Passengers through DFW International Airport in 2024, the world’s third busiest'],
    ['~29%', 'DFW residents who are Hispanic or Latino (2020 Census)'],
  ] }),
  cards(p, 'areas', { title: 'Key Areas Across Dallas–Fort Worth', cta: 'Explore Dallas Locations', leads: ['Different parts of the metro area serve different audiences and campaign objectives. These are some of the environments advertisers can consider when planning a DFW campaign.'], cols: 3, cards: [
    ['', 'Downtown Dallas &amp; the Arts District', 'Corporate offices, hotels, convention traffic and the largest contiguous urban arts district in the U.S. bring together professionals, business travellers and visitors.'],
    ['', 'Uptown &amp; Victory Park', 'Dining, nightlife, residential towers and the American Airlines Center make these neighbourhoods relevant for lifestyle, entertainment and consumer brands.'],
    ['', 'Retail Destinations: NorthPark Center &amp; Galleria Dallas', 'Two of the region’s best-known shopping destinations, suited to fashion, beauty, technology and other retail-led campaigns.'],
    ['', 'Airports: DFW International &amp; Dallas Love Field', 'DFW connects the region to destinations across the U.S. and the world, and Love Field serves high-frequency domestic travellers. Both suit travel, hospitality and business audiences.'],
    ['', 'Highway Corridors: I-35E, I-635, US-75 &amp; the Dallas North Tollway', 'DFW is a car-led metro, and its main corridors carry daily commuter traffic between residential suburbs, business districts and retail centres.'],
    ['', 'Fort Worth, Arlington &amp; the Northern Suburbs', 'Sundance Square in Fort Worth, Arlington’s stadium and entertainment district, and fast-growing business hubs such as Plano and Frisco extend reach across the wider metro.'],
  ], note: 'Specific advertising locations and formats are subject to media-owner inventory, availability and campaign requirements.' }),
  steps(p, 'intel', { title: 'Make Location Intelligence Part of Your Media Strategy', cta: 'Plan Your Dallas Campaign', leads: ['A strong DOOH campaign starts with understanding the relationship between audiences, locations and campaign objectives. Through Moving Walls’ planning capabilities, advertisers can:'], steps: [
    ['target', 'Identify Relevant Locations', 'Explore media opportunities across business districts, retail environments, transit corridors and other high-activity areas.'],
    ['users', 'Understand Audience Movement', 'Use audience intelligence to inform location selection and campaign planning.'],
    ['layers', 'Optimise Media Distribution', 'Evaluate how different placements can complement one another across the wider metropolitan market.'],
    ['bars', 'Plan with Greater Visibility', 'Access inventory insights and campaign forecasting to support more informed media investment decisions.'],
  ] }),
  prose(p, 'incr', { title: 'Measure the Incremental Impact of DOOH', leads: [
    'Visibility is an important part of outdoor advertising, but understanding the additional value generated by a campaign is equally important.',
    'Incrementality measurement helps advertisers assess whether DOOH contributes additional audience reach, engagement and business outcomes beyond what existing marketing activities would have achieved.',
    'With Moving Walls’ measurement capabilities, advertisers can go beyond campaign delivery metrics to evaluate the incremental contribution of DOOH. By connecting exposure data with relevant audience, mobility and outcome signals, brands can better understand how outdoor advertising contributes to their broader media strategy.',
    'This provides a more informed perspective on campaign effectiveness, helping advertisers assess the value of DOOH alongside other media channels.',
  ] }),
  // The doc's "Build Your Next DOOH Campaign in Dallas" section is merged into the blue closing banner (Dg, 25 Nov)
])

const buf = await sharp(PHOTO).resize(1280, 720, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toBuffer()
const asset = await c.assets.upload('image', buf, { filename: 'dooh-advertising-dallas-free.webp', source: { name: 'wikimedia-commons', id: 'File:Dallas at dusk.jpg', url: 'https://commons.wikimedia.org/wiki/File:Dallas_at_dusk.jpg' } })
const hero = { _type: 'image', alt: 'Downtown Dallas skyline at dusk', asset: { _type: 'reference', _ref: asset._id } }
const faq = (list) => list.map(([question, answer]) => ({ _key: k(), question, answer }))
const ID = 'city-us-dallas'
if (await c.fetch('count(*[_type=="locationCity" && slug.current=="dallas" && country._ref==$us && !(_id in [$id, "drafts." + $id])])', { us: US_ID, id: ID })) throw new Error('Dallas already exists')
await c.createOrReplace({
  _id: `drafts.${ID}`, _type: 'locationCity', city: 'Dallas', slug: { _type: 'slug', current: 'dallas' },
  country: { _type: 'reference', _ref: US_ID }, order: 7, isActive: true,
  heroImage: hero,
  heroTitle: 'Plan Smarter DOOH Campaigns Across Dallas',
  fullDescription: 'Dallas is one of the key commercial centres in Texas, with a diverse mix of business districts, retail destinations, entertainment venues and residential communities. As activity extends across the wider Dallas Fort Worth metropolitan area, brands have opportunities to connect with audiences across different locations, environments and daily routines.\n\nFor advertisers, this creates an opportunity to move beyond individual placements and consider how Digital Out-of-Home (DOOH) advertising can work together across a wider geographic area. With the right planning and audience insights, campaigns can be aligned with where people spend their time, how they move and the environments in which they are most likely to engage.',
  description: 'Reach professionals, shoppers, commuters and travellers across Dallas–Fort Worth, from Downtown and Uptown to DFW Airport, with DOOH.',
  ctaButtonText: 'Explore DOOH Opportunities in Dallas', showAllLocationsButton: true, contactFormUrl: FORM,
  sectionsPosition: 'before-faqs',
  faqs: faq([
    ['What is DOOH advertising in Dallas?', 'DOOH advertising uses digital screens across public spaces, retail locations, transit environments and commercial areas to reach audiences across Dallas.'],
    ['Where can brands advertise in Dallas?', 'Brands can explore digital billboard, retail, transit and other outdoor media opportunities, depending on available inventory and campaign objectives.'],
    ['Can DOOH campaigns target specific audiences in Dallas?', 'Yes. Audience intelligence and location insights can help advertisers identify relevant locations and plan campaigns around their target audiences.'],
    ['Can advertisers buy DOOH inventory programmatically in Dallas?', 'Yes. Programmatic DOOH enables automated buying of eligible digital screen inventory, supporting flexible campaign activation and audience-based planning.'],
    ['How can advertisers measure DOOH incrementality in Dallas?', 'Incrementality measurement helps assess the additional reach and outcomes generated by DOOH beyond existing media activities.'],
    ['How does Moving Walls support DOOH campaigns in Dallas?', 'Moving Walls combines audience intelligence, inventory discovery, campaign planning and measurement to support data-informed DOOH advertising.'],
  ]),
  sections: [
    { ...deEmbed, _key: k(), title: 'custom html', code },
    { _key: k(), _type: 'successStories', backgroundColor: 'gray', cardStyle: 'image', sectionHeading: 'See the Proof', stories: [{ _key: k(), _type: 'successStoryItem', contentType: 'caseStudy', caseStudyRef: { _type: 'reference', _ref: AHA } }] },
    { ...logos, _key: k() },
    { _key: k(), _type: 'ctaBanner', backgroundColor: 'blue', heading: 'Build Your Next DOOH Campaign in Dallas', subheading: 'Whether you are planning a regional campaign or expanding your outdoor advertising across Dallas, Moving Walls brings together inventory discovery, audience intelligence, campaign planning and measurement. Connect with us to discover media inventory and plan your next OOH and DOOH campaign with greater confidence.', ctaText: 'Talk to Our Team', ctaLink: FORM },
  ],
  seo: { _type: 'seo', metaTitle: 'DOOH Advertising in Dallas | Dallas–Fort Worth OOH', metaDescription: 'Plan DOOH across Dallas–Fort Worth, from Downtown, Uptown and NorthPark Center to DFW Airport and major highways, with audience-led planning.', enableKeywords: false, noIndex: false, ogImage: hero },
})
console.log('Draft created: /locations/united-states/dallas')

