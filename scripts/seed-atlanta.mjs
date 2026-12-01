// Creates a DRAFT Atlanta market page under the United States page (1 Dec 2026):
//   /locations/united-states/atlanta — from the "Atlanta" tab of the "US Market - Hyperlocal landing page" Google Doc
//   (Safwaan "ok, pls proceed" 27 Nov 2026; kept general, no Atlanta-specific media locations, per Sherlee/Safwaan).
// Per Dg, extras: a "Metro Atlanta at a Glance" stats strip (Census 2024 metro population, ACI 2024 Hartsfield-Jackson
// passengers, 2020 Census Hispanic + Asian share via ARC) and one sentence on Atlanta's multicultural audiences, plus the
// US AHA case study. Same look as Dallas (helpers copied from seed-dallas.mjs). Card blurb and SEO written here.
// Hero: CC0 Wikimedia Commons "Midtown atlanta.jpg".
// Usage: node scripts/seed-atlanta.mjs <path to midtown.jpg>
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
    // Atlanta: start grey (after the dark hero) so the page alternates through See the Proof (grey), logos (white), FAQs (grey)
    const bg = i % 2 === 0 ? '#F6F8FC' : '#FFFFFF'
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


// ---------------- Atlanta ----------------
const AHA = 'dsdzDBKQU3TOwM9o6lPThv' // US case study, also on New York / New Jersey / Dallas
const PHOTO = process.argv[2]
if (!PHOTO) { console.error('Pass the hero photo path'); process.exit(1) }
const { px } = await import('./data/location-seo-nov2026/pxwidth.mjs')
const p = 'atl'
const code = compose(p, [
  prose(p, 'reach', { title: 'Reach Audiences Across Atlanta’s Diverse Environments', leads: [
    'Atlanta’s advertising landscape extends across several distinct audience environments.',
    'Business districts bring together professionals and business travellers, while retail and entertainment destinations attract shoppers, families and visitors. The city’s extensive transportation network also creates opportunities for advertisers to connect with people as they move between different parts of the metropolitan area.',
    'Metro Atlanta is also one of the most diverse regions in the U.S. It is home to one of the country’s largest Black communities, growing Hispanic and Latino communities, and fast-growing Asian communities, including Indian, Korean, Vietnamese and Chinese, so brands can connect with many cultural communities within one market.',
    'These environments offer different opportunities depending on the campaign objective. Moving Walls helps advertisers explore OOH and DOOH inventory across relevant locations, supporting media planning decisions based on audience context, geographic relevance and campaign requirements.',
  ] }),
  stats(p, 'glance', { title: 'Metro Atlanta at a Glance', leads: ['A large, growing metropolitan market with the world’s busiest airport and a highly diverse population.'], items: [
    ['6.4M', 'Residents in the Atlanta metro area (2024)'],
    ['108M', 'Passengers through Hartsfield-Jackson Atlanta International Airport in 2024, the world’s busiest'],
    ['1 in 5', 'Metro Atlanta residents who are Hispanic or Asian (2020 Census)'],
  ] }),
  steps(p, 'move', { title: 'Turn Audience Movement into Better Media Decisions', cta: 'Plan Your Atlanta Campaign', leads: [
    'In a market with varied audience environments, location selection plays an important role in campaign effectiveness. Rather than approaching each advertising placement independently, brands can consider how different locations contribute to a connected media strategy.',
    'Moving Walls supports this approach, helping advertisers make more informed decisions about where and how their DOOH campaigns should be activated:',
  ], steps: [
    ['users', 'Audience-Led Planning', 'Use audience intelligence to understand the relevance of different locations to campaign objectives.'],
    ['target', 'Contextual Location Selection', 'Explore opportunities across transportation, retail, commercial and entertainment environments.'],
    ['layers', 'Cross-Location Planning', 'Consider how multiple media placements can work together to reach audiences across different parts of their journeys.'],
    ['bars', 'Inventory Discovery and Forecasting', 'Evaluate available media opportunities and plan campaign distribution with greater visibility.'],
  ] }),
  prose(p, 'incr', { title: 'Understand the Incremental Value of Every Campaign', leads: [
    'For advertisers investing across multiple channels, understanding what DOOH adds to the overall media mix is essential. Incrementality provides a way to evaluate the additional contribution of a campaign rather than simply measuring its overall exposure.',
    'Through Moving Walls’ measurement capabilities, advertisers can assess how DOOH contributes incremental reach and supports measurable campaign outcomes. By connecting advertising exposure with audience movement, footfall and relevant outcome data, brands can gain a better understanding of the role outdoor media plays in influencing consumer behaviour.',
    'This is particularly valuable when evaluating DOOH alongside other media channels, as it helps distinguish the contribution of outdoor advertising from results that may have occurred through existing marketing activity.',
    'The result is a more comprehensive approach to campaign evaluation, helping brands make better-informed decisions about future media investments.',
  ] }),
  // The doc's "Make Your Next Campaign Count in Atlanta" section is the blue closing banner (one closing CTA, as on Dallas)
])

const seo = {
  metaTitle: 'DOOH Advertising in Atlanta | Metro Atlanta OOH Campaigns',
  metaDescription: 'Plan DOOH across metro Atlanta’s business, retail, transit and entertainment environments, with audience-led planning and incrementality measurement.',
}
const tw = px(seo.metaTitle, 20), dw = px(seo.metaDescription, 14)
console.log('SEO px:', tw, dw)
if (tw > 600 || dw > 960) throw new Error('SEO too wide')

const buf = await sharp(PHOTO).resize(1280, 720, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toBuffer()
const asset = await c.assets.upload('image', buf, { filename: 'dooh-advertising-atlanta-free.webp', source: { name: 'wikimedia-commons', id: 'File:Midtown atlanta.jpg', url: 'https://commons.wikimedia.org/wiki/File:Midtown_atlanta.jpg' } })
const hero = { _type: 'image', alt: 'Atlanta skyline at dusk with traffic on the Downtown Connector', asset: { _type: 'reference', _ref: asset._id } }
const faq = (list) => list.map(([question, answer]) => ({ _key: k(), question, answer }))
const ID = 'city-us-atlanta'
if (await c.fetch('count(*[_type=="locationCity" && slug.current=="atlanta" && country._ref==$us && !(_id in [$id, "drafts." + $id])])', { us: US_ID, id: ID })) throw new Error('Atlanta already exists')
await c.createOrReplace({
  _id: `drafts.${ID}`, _type: 'locationCity', city: 'Atlanta', slug: { _type: 'slug', current: 'atlanta' },
  country: { _type: 'reference', _ref: US_ID }, order: 8, isActive: true,
  heroImage: hero,
  heroTitle: 'Connecting Brands with Audiences Across Atlanta Through DOOH',
  fullDescription: 'Atlanta is a city shaped by movement, culture and commercial activity. From its busy transportation networks and corporate districts to its retail destinations, entertainment venues and cultural neighbourhoods, the city brings together audiences with different interests, routines and reasons for being there.\n\nFor advertisers, this creates opportunities to connect with people across multiple environments and moments throughout their day. Digital Out-of-Home (DOOH) advertising provides a way to build visibility across these environments, helping brands reach audiences beyond traditional media touchpoints.\n\nHowever, an effective campaign requires more than being present in busy locations. Understanding where audiences are, how they move and which environments align with campaign objectives is essential to making outdoor media investments more meaningful.',
  description: 'Reach professionals, shoppers, commuters and travellers across Atlanta’s business, retail, transit and entertainment environments with DOOH.',
  ctaButtonText: 'Explore DOOH in Atlanta', showAllLocationsButton: true, contactFormUrl: FORM,
  sectionsPosition: 'before-faqs',
  faqs: faq([
    ['Why should brands consider DOOH advertising in Atlanta?', 'Atlanta offers opportunities to reach audiences across business districts, transportation networks, retail destinations and entertainment environments.'],
    ['Which locations are suitable for DOOH campaigns in Atlanta?', 'Advertisers can explore commercial areas, transit environments, shopping destinations and other high-activity locations based on campaign objectives and inventory availability.'],
    ['How does audience intelligence improve DOOH planning in Atlanta?', 'Audience intelligence helps advertisers understand audience movement and identify locations that align with their campaign objectives.'],
    ['How does incrementality measurement help DOOH advertisers in Atlanta?', 'It helps advertisers understand the additional contribution of DOOH by evaluating incremental audience reach and measurable campaign outcomes.'],
    ['How can Moving Walls help measure DOOH campaign performance?', 'Moving Walls connects advertising exposure with relevant audience and outcome data, helping advertisers evaluate campaign effectiveness and incremental impact.'],
  ]),
  sections: [
    { ...deEmbed, _key: k(), title: 'custom html', code },
    { _key: k(), _type: 'successStories', backgroundColor: 'gray', cardStyle: 'image', sectionHeading: 'See the Proof', stories: [{ _key: k(), _type: 'successStoryItem', contentType: 'caseStudy', caseStudyRef: { _type: 'reference', _ref: AHA } }] },
    { ...logos, _key: k() },
    { _key: k(), _type: 'ctaBanner', backgroundColor: 'blue', heading: 'Make Your Next Campaign Count in Atlanta', subheading: 'Atlanta offers advertisers opportunities to connect with audiences across business, retail, transportation and entertainment environments. Moving Walls brings together media inventory discovery, audience intelligence, campaign planning and measurement. Connect with us to discover relevant inventory and plan a campaign aligned with your marketing objectives.', ctaText: 'Talk to Our Team', ctaLink: FORM },
  ],
  seo: { _type: 'seo', ...seo, enableKeywords: false, noIndex: false, ogImage: hero },
})
console.log('Draft created: /locations/united-states/atlanta')
