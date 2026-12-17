// Creates DRAFTS (17 Dec 2026) of six LATAM country pages from the "LATAM Landing pages" Google Doc
// (1D2IWaraCvwWhOZ0J5Ffr2WoLkoo_wq3TpkWTDaDN_NA): Mexico, Brazil, Peru, Chile, Argentina, Colombia at /locations/<slug>.
// English only. Same Germany section styles as the United States page; Americas contact form on every button except
// Mexico's "Partner with Moving Walls" (general contact form). Each page keeps its own doc section order.
// The country template has no subtitle or second hero button: the doc's subtitles open the hero text and the
// secondary CTAs sit on the closing banner. SEO titles, descriptions and card blurbs written here (no brand in titles).
// Usage: node scripts/seed-latam-countries.mjs [--dry] [slug …]   (hero photos: scripts/data/latam-heroes.json)
import fs from 'fs'
import { createClient } from '@sanity/client'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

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
    </ol>${d.after ? `
    <p style="max-width:860px;margin:28px auto 0;text-align:center;font-size:16px;line-height:1.7;color:#5B6472">${d.after}</p>` : ""}${d.links ? outlineBtns(cls, d.links) : d.cta ? btn(cls, d.cta, d.ctaHref) : ''}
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


// ---------------- LATAM country pages ----------------
const { px } = await import('./data/location-seo-nov2026/pxwidth.mjs')
const CONTACT = 'https://forms.zohopublic.com/movingwallsholdingpteltd/form/MWContactUs/formperma/U0Rmmz1KaZyfpwtqHbfK6sbw19RecVMg6aMmZ3G0vuw' // site-wide contact form
const AMERICAS = '/locations/americas'
const CK = '4WosXPXvlMgq3tPqrVefrt' // Calvin Klein Vietnam case study
// Optional hero photos: scripts/data/latam-heroes.json → { "<slug>": { "asset": "image-…", "alt": "…" } }
const HEROES = fs.existsSync('scripts/data/latam-heroes.json') ? JSON.parse(fs.readFileSync('scripts/data/latam-heroes.json', 'utf8')) : {}
const L = (href, text) => LINK(href, text)

const PAGES = [
  // ---------------- Mexico ----------------
  {
    p: 'mx', slug: 'mexico', name: 'Mexico',
    h1: 'DOOH Advertising in Mexico',
    hero: 'Mexico’s diverse consumer markets, growing urban centres and strong tourism activity create opportunities for brands to connect with audiences across multiple environments. From busy commercial districts and transport corridors to retail destinations and tourist hotspots, Out-of-Home (OOH) and Digital Out-of-Home (DOOH) advertising offer effective ways to build visibility and reach audiences throughout their daily journeys.\n\nMoving Walls helps advertisers and agencies plan outdoor campaigns using audience intelligence, location insights and campaign measurement capabilities. Whether you are targeting specific Mexican markets or coordinating campaigns across the Americas, our technology supports a more connected approach to OOH planning and activation.',
    heroCta: 'Explore OOH Advertising in Mexico',
    card: 'Reach audiences across Mexico City, Monterrey, Guadalajara, Cancún and Tijuana with OOH and DOOH, planned with audience intelligence.',
    seo: ['Billboard & DOOH Advertising in Mexico | Outdoor Media', 'Plan billboard and DOOH campaigns across Mexico City, Monterrey, Guadalajara, Cancún and Tijuana, with audience-led planning and measurement.'],
    sections: (p) => [
      cards(p, 'markets', { title: 'Reach Audiences Across Mexico’s Key Markets', leads: ['Mexico’s advertising opportunities extend across metropolitan areas, business districts, retail destinations and tourism-led markets. Understanding where audiences live, work, shop and travel helps advertisers make more informed location decisions.'], cols: 3, cards: [
        [null, 'Mexico City', 'Reach audiences across major business districts, commercial corridors, shopping destinations and high-activity urban environments. Mexico City’s extensive commercial and transport networks create opportunities for brands seeking broad visibility and location-specific engagement.'],
        [null, 'Monterrey', 'Connect with audiences across an important industrial and business centre, including commercial districts, retail destinations and commuter environments. Monterrey offers opportunities for brands targeting business professionals and urban consumers.'],
        [null, 'Guadalajara', 'Engage consumers across retail destinations, business districts, cultural areas and everyday urban environments. Its combination of commercial activity and metropolitan growth makes it an important market for regional campaigns.'],
        [null, 'Cancún and Riviera Maya', 'Explore opportunities to reach domestic and international visitors across tourism, hospitality, shopping and entertainment environments. These destinations are relevant for travel, lifestyle, hospitality and consumer brands.'],
        [null, 'Tijuana and Northern Mexico', 'Consider audiences across commercial centres, border-related travel corridors and regional business environments. These markets provide opportunities for brands looking to connect with consumers across northern Mexico.'],
      ], note: 'The availability of advertising formats and media locations varies by market and media owner.' }),
      steps(p, 'flow', { title: 'From Planning to Measurement with Moving Walls', leads: ['Moving Walls brings together technology and data to support different stages of the OOH advertising process.'], steps: [
        ['target', 'MW Planner – Discover and Plan', `Explore media opportunities, assess locations and use audience intelligence to inform campaign planning. ${L('/mw-planner', 'MW Planner')} helps advertisers make more informed decisions about location selection and campaign strategy.`],
        ['bolt', 'MW Market and MW Activate – Access and Activate', `Support media discovery, buying and campaign activation workflows, subject to available market integrations and inventory. ${L('/mw-market', 'MW Market')} and ${L('/mw-activate', 'MW Activate')} help connect planning decisions with campaign execution.`],
        ['bars', 'MW Measure and MW Science – Evaluate Performance', `Support campaign measurement and audience insights, including opportunities to evaluate campaign effectiveness and brand impact with ${L('/mw-measure', 'MW Measure')} and ${L('/mw-science', 'MW Science')}.`],
      ], after: 'This connected approach helps advertisers move beyond individual media placements towards more informed planning, activation and evaluation.', cta: 'Explore MW Planner', ctaHref: '/mw-planner' }),
      cards(p, 'meas', { title: 'Measure Campaign Effectiveness Beyond Visibility', leads: ['Campaign visibility is an important starting point, but understanding how outdoor advertising contributes to business outcomes is equally important.', 'Moving Walls’ measurement capabilities help advertisers evaluate campaign performance through relevant data and measurement methodologies. Depending on campaign objectives and available data, measurement approaches can include:'], cols: 3, cards: [
        [null, 'Audience and Impression Analysis', 'Understand estimated campaign exposure and audience reach through relevant audience and impression metrics.'],
        [null, 'Mobility and Footfall Analysis', 'Evaluate movement patterns and visits to selected locations to understand how audiences interact with physical environments.'],
        [null, 'Brand Lift Studies', 'Assess changes in brand awareness, consideration and other brand metrics to understand the impact of advertising exposure.'],
        [null, 'Incrementality Measurement', 'Understand the additional impact associated with advertising exposure by comparing exposed and control groups where the methodology and data permit.'],
        [null, 'Cross-Channel Evaluation', 'Explore how OOH exposure contributes to broader marketing performance and how outdoor campaigns complement other media channels.'],
      ], note: 'The objective is to provide advertisers with a more meaningful view of campaign effectiveness, rather than relying solely on placement visibility.' }),
      cards(p, 'why', { title: 'Why Work with Moving Walls for Mexico OOH Advertising?', leads: ['Moving Walls combines OOH technology, audience intelligence and measurement capabilities to support advertisers, agencies and media owners across markets.'], cols: 3, cards: [
        [null, 'Audience-Led Planning', 'Make more informed media decisions using audience and location insights.'],
        [null, 'Connected Market Access', `Explore advertising opportunities across Mexico and the ${L(AMERICAS, 'wider Americas')}.`],
        [null, 'Flexible Activation', 'Support direct and programmatic buying workflows where inventory integrations are available.'],
        [null, 'Measurement Capabilities', 'Evaluate campaign performance through audience insights and relevant measurement methodologies.'],
        [null, 'Cross-Market Coordination', 'Support agencies planning campaigns across multiple countries and regions.'],
        [null, 'Technology-Led Workflows', 'Bring media discovery, planning, activation and measurement into a more connected process.'],
      ], note: 'Whether you are an agency planning a regional campaign, a brand entering the Mexican market or a media owner exploring advertising partnerships, Moving Walls can help you evaluate the right opportunities.' }),
    ],
    banner: ['Explore OOH Advertising Opportunities in Mexico', 'Mexico presents opportunities for advertisers looking to connect with audiences across major cities, commercial districts, retail destinations and tourism environments. Whether you are planning a local campaign or expanding your OOH strategy across Latin America, Moving Walls can help you explore relevant media opportunities and build a more connected approach to planning, activation and measurement. Ready to explore the Mexican OOH market?', 'Plan Your Mexico OOH Campaign', ['Partner with Moving Walls', FORM]],
    faqs: [
      ['What are the opportunities for OOH advertising in Mexico?', 'Mexico offers OOH advertising opportunities across metropolitan areas, business districts, retail destinations, transport corridors and tourism markets. Advertisers can explore traditional billboards, digital screens and other outdoor media formats depending on local inventory availability.'],
      ['Which are the key markets for outdoor advertising in Mexico?', 'Mexico City, Monterrey, Guadalajara, Cancún, Tijuana and Puebla are relevant markets for advertisers considering campaigns across different consumer, commercial and tourism environments.'],
      ['What types of OOH advertising formats are available in Mexico?', 'Common OOH formats include traditional billboards, roadside advertising, transit advertising, street furniture and digital outdoor screens. Actual availability depends on the media owner and location.'],
      ['What is Digital Out-of-Home (DOOH) advertising?', 'DOOH refers to digital advertising displayed on screens in public environments, including shopping centres, transport locations, commercial districts and roadside settings. Unlike static OOH, digital formats can support dynamic creative and scheduled content delivery.'],
      ['Can advertisers run programmatic DOOH campaigns in Mexico?', 'Programmatic DOOH enables advertisers to purchase digital outdoor advertising through automated technology platforms. Campaign execution in Mexico depends on participating media owners, available inventory and platform integrations.'],
    ],
  },
  // ---------------- Brazil ----------------
  {
    p: 'br', slug: 'brazil', name: 'Brazil',
    h1: 'DOOH Advertising in Brazil',
    hero: 'Plan and activate DOOH campaigns across Brazil.\n\nBrazil’s advertising landscape spans major business centres, retail destinations, commuter corridors and regional markets. Reaching the right audience requires more than selecting individual billboard locations. Moving Walls helps brands and agencies identify relevant DOOH opportunities across Brazil and coordinate campaign activation through connected media partners.',
    heroCta: 'Plan Your Brazil DOOH Campaign',
    card: 'Plan DOOH across São Paulo, Rio de Janeiro, Brasília, Belo Horizonte, Curitiba and Porto Alegre through connected media partners.',
    seo: ['DOOH & Billboard Advertising in Brazil | São Paulo & Rio', 'Plan DOOH campaigns across São Paulo, Rio de Janeiro, Brasília, Belo Horizonte, Curitiba and Porto Alegre, with direct and programmatic buying.'],
    sections: (p) => [
      cards(p, 'markets', { title: 'Plan Across Brazil’s Major Advertising Markets', leads: ['Digital out-of-home opportunities across key cities.'], cols: 3, cards: [
        [null, 'São Paulo', 'Brazil’s major business and commercial centre, with corporate hubs, retail destinations and high-traffic urban routes. Relevant for campaigns targeting professionals, consumers and business audiences.'],
        [null, 'Rio de Janeiro', 'A prominent tourism and lifestyle market, with advertising opportunities around retail, leisure and visitor destinations. Relevant for travel, hospitality, entertainment and consumer brands.'],
        [null, 'Brasília', 'Brazil’s capital and an important centre for government institutions, corporate offices and professional audiences. Relevant for financial services, corporate communications and B2B campaigns.'],
        [null, 'Belo Horizonte', 'A major regional commercial market, with retail activity, residential communities and urban commuter routes. Relevant for FMCG, automotive and retail campaigns.'],
        [null, 'Curitiba', 'A business and technology-oriented urban market with shopping destinations and established commuter networks. Relevant for technology, education, automotive and retail brands.'],
        [null, 'Porto Alegre', 'An important commercial centre in southern Brazil, with a mix of business, retail and consumer environments. Relevant for regional campaigns and consumer-facing brands.'],
      ] }),
      cards(p, 'aud', { title: 'Reach Audiences Across Different DOOH Environments', leads: ['Campaign planning can consider different real-world audience contexts:'], cols: 3, cards: [
        [null, 'Commuters', 'Roadside environments and major urban routes during weekday travel periods.'],
        [null, 'Shoppers', 'Shopping centres and retail districts for product launches and promotional campaigns.'],
        [null, 'Professionals', 'Business districts and commercial corridors for B2B and financial services.'],
        [null, 'Tourists and Leisure Audiences', 'Destination and hospitality areas, subject to venue access.'],
        [null, 'Local Consumers', 'Residential and neighbourhood commercial areas for regional brand awareness.'],
      ] }),
      steps(p, 'flow', { title: 'From Planning to Campaign Measurement', leads: ['Connect your DOOH workflow with Moving Walls.'], steps: [
        ['target', 'MW Planner', `Use audience and location intelligence to assess relevant cities, environments and campaign opportunities with ${L('/mw-planner', 'MW Planner')}.`],
        ['bolt', 'MW Activate', `Support direct and programmatic DOOH activation through connected media partners with ${L('/mw-activate', 'MW Activate')}, depending on available inventory and integrations.`],
        ['bars', 'MW Measure', `Bring campaign delivery and available audience signals into a more consistent reporting workflow with ${L('/mw-measure', 'MW Measure')}.`],
        ['layers', 'MW Studio', `Support creative adaptation based on the selected inventory and media-owner specifications with ${L('/mw-studio', 'MW Studio')}.`],
      ] }),
    ],
    banner: ['Plan Your Brazil DOOH Campaign', 'Tell us your target audience, preferred cities, campaign dates and objectives. The Moving Walls Americas team can help assess relevant opportunities and activation options through available partners.', 'Talk to the Moving Walls Americas Team', ['Explore Moving Walls Americas', AMERICAS]],
    faqs: [
      ['What is DOOH advertising in Brazil?', 'Digital out-of-home advertising uses digital screens in public and commercial environments to display advertising. Creative can be scheduled and adapted according to the campaign and available screen capabilities.'],
      ['Can I run a DOOH campaign across multiple Brazilian cities?', 'Multi-city campaigns can be planned under one brief. The cities, screens and campaign schedules depend on participating media-owner inventory.'],
      ['Can I buy programmatic DOOH in Brazil?', 'Programmatic activation is possible where digital inventory and partner integrations support it. Direct buying may also be considered.'],
      ['Can I select specific locations?', 'Location selection can be included in the campaign brief. Final options depend on available inventory and media-owner requirements.'],
      ['How can I measure a DOOH campaign?', 'Measurement can include campaign delivery and available audience signals. Additional outcome studies depend on the campaign objective and supporting data.'],
      ['Can Brazil be included in a wider Americas campaign?', 'Yes. Brazil can be considered as part of a wider regional plan, subject to available partners, inventory and campaign requirements.'],
    ],
  },
  // ---------------- Peru ----------------
  {
    p: 'pe', slug: 'peru', name: 'Peru',
    h1: 'DOOH Advertising in Peru',
    hero: 'Peru’s advertising landscape includes financial districts, commercial centres, residential neighbourhoods, shopping destinations and coastal leisure areas. Each environment offers different opportunities for brands to connect with audiences throughout the day.\n\nMoving Walls helps brands and agencies plan digital out-of-home campaigns using audience and location insights, identify relevant media opportunities and coordinate activation through connected local media partners.',
    heroCta: 'Plan Your Peru DOOH Campaign',
    card: 'Plan DOOH across Lima, from San Isidro and Miraflores to Lima Norte, plus Arequipa, Trujillo and Piura.',
    seo: ['DOOH & Billboard Advertising in Peru | Lima Digital Screens', 'Plan DOOH campaigns in Lima, from San Isidro and Miraflores to Lima Norte, and in Arequipa, Trujillo and Piura, timed around Peruvian moments.'],
    sections: (p) => [
      cards(p, 'lima', { title: 'Where Can Your Campaign Reach Audiences in Lima?', leads: ['Lima offers a range of commercial, residential and leisure environments. Campaign planning can consider the following locations based on audience profiles and brand objectives.'], cols: 3, cards: [
        [null, 'San Isidro', 'A major financial and business district with corporate offices, financial institutions and a concentration of working professionals. Relevant for banking, financial services, B2B communications and premium brand campaigns.'],
        [null, 'Miraflores', 'A prominent commercial and tourism district with hotels, shopping areas, restaurants and international visitors. Suitable for travel, hospitality, lifestyle, entertainment and consumer brand campaigns.'],
        [null, 'Barranco', 'Known for its cultural attractions, restaurants, nightlife and creative community. Relevant for food and beverage, entertainment, lifestyle and tourism campaigns.'],
        [null, 'Santiago de Surco and La Molina', 'Residential areas with family communities, shopping destinations and commercial activity. Potential campaign categories include automotive, education, real estate and retail.'],
        [null, 'Los Olivos and Independencia', 'Important commercial and residential areas in Lima Norte, with shopping centres and active local consumer markets. Relevant for FMCG, telecommunications, retail promotions and consumer-focused campaigns.'],
        [null, 'Lima Este and Lima Sur', 'Areas characterised by residential neighbourhoods, local commercial centres and daily commuter movement. Suitable for consumer brands, public awareness initiatives and regional campaigns.'],
      ], note: 'Specific screen locations, formats and availability are confirmed with participating media owners during campaign planning.' }),
      cards(p, 'beyond', { title: 'Take Your Campaign Beyond Lima', leads: ['When campaign objectives extend beyond the capital, additional regional markets can be considered.'], cols: 3, cards: [
        [null, 'Arequipa', 'Explore commercial and retail environments to reach regional consumer and business audiences.'],
        [null, 'Trujillo', 'Consider opportunities to connect with audiences across northern Peru’s commercial and urban areas.'],
        [null, 'Piura', 'Explore regional consumer markets and seasonal campaign opportunities.'],
      ], note: 'The availability of digital screens outside Lima varies by market and is confirmed with local media partners.' }),
      cards(p, 'moments', { title: 'Plan Around Peruvian Moments, Not Just Locations', leads: ['Campaign timing can help brands align their messaging with relevant audience activities and seasonal opportunities.'], cols: 3, cards: [
        ['July', 'Fiestas Patrias', 'Peru’s national celebrations create relevant seasonal contexts for retail, travel, food and beverage campaigns.'],
        ['January to March', 'Summer Season', 'Coastal leisure and travel activity can offer opportunities for hospitality, tourism and consumer brands, subject to available locations.'],
        [null, 'Payday and Weekend Retail Periods', 'Shopping activity in Lima’s commercial districts and regional centres can inform promotional campaign schedules.'],
        [null, 'Football and Major Events', 'Match days and major events can offer campaign opportunities where suitable screen inventory, venue access and advertising rights are available.'],
        [null, 'Weekday Commuting Periods', 'Morning and evening travel periods can inform daypart planning along major urban routes.'],
      ] }),
    ],
    banner: ['Plan Your Peru DOOH Campaign', 'Whether you are looking to reach business professionals in San Isidro, consumers in Lima’s commercial districts or audiences across regional markets, the right campaign starts with a clear understanding of your objectives. Share your target audience, preferred locations, campaign dates and budget. The Moving Walls Americas team can help assess relevant media opportunities and activation options through available partners.', 'Talk to the Moving Walls Americas Team', ['Explore Moving Walls Americas', AMERICAS]],
    faqs: [
      ['What is digital out-of-home advertising?', 'Digital out-of-home advertising uses digital screens in public and commercial environments to display advertising. Campaign creative can be scheduled and adapted according to screen capabilities and media-owner requirements.'],
      ['Which areas of Lima are suitable for DOOH advertising?', 'The choice depends on your target audience and campaign objectives. San Isidro is relevant for business audiences, while Miraflores offers tourism and lifestyle contexts. Other districts can be considered for residential, retail and commuter audiences.'],
      ['How much does a digital billboard cost in Lima?', 'Pricing depends on the district, screen format, campaign duration, schedule and media-owner rates. Available options can be assessed against your campaign budget.'],
      ['Can I run programmatic DOOH campaigns in Peru?', 'Programmatic activation is possible where digital screens and partner integrations support it. Direct buying may also be considered.'],
      ['How can I measure a DOOH campaign in Peru?', 'Measurement can include campaign delivery and available audience signals. Additional outcome studies depend on campaign objectives, data availability and supporting measurement capabilities.'],
    ],
  },
  // ---------------- Chile ----------------
  {
    p: 'cl', slug: 'chile', name: 'Chile',
    h1: 'Chile DOOH: Plan by Audience. Measure by Impact.',
    hero: 'A successful DOOH campaign is not just about choosing screens. It starts with understanding where your audience spends time, selecting relevant locations and deciding what you want to measure. Moving Walls brings these elements together to help brands and agencies plan, activate and measure campaigns across Chile.',
    heroCta: 'Plan Your Chile Campaign',
    card: 'Plan DOOH across Santiago’s comunas, from Las Condes and Providencia to Maipú, and measure what the campaign delivered.',
    seo: ['DOOH & Billboard Advertising in Chile | Santiago Screens', 'Plan DOOH across Santiago’s comunas, from Las Condes and Providencia to Maipú, and measure campaign delivery, brand lift and visits.'],
    sections: (p) => [
      cards(p, 'santiago', { title: 'Reach the Right Audiences Across Santiago', leads: ['The right location depends on who you want to reach. Santiago’s comunas offer different audience and planning contexts, making location selection an important part of campaign strategy.'], cols: 3, cards: [
        [null, 'Las Condes and Vitacura', 'Corporate offices, premium retail and business audiences make these areas relevant planning contexts for financial services, luxury brands, automotive and B2B campaigns.'],
        [null, 'Providencia', 'A mix of offices, dining and commuter activity creates opportunities for lifestyle, technology and telecommunications campaigns.'],
        [null, 'Santiago Centro', 'Government offices, universities and high-footfall areas offer planning contexts for education, public information and broader-reach campaigns.'],
        [null, 'Ñuñoa and La Reina', 'Residential communities and young professionals make these areas relevant for entertainment, fitness and delivery-focused brands.'],
        [null, 'Maipú, Puente Alto and La Florida', 'Large residential populations and regional shopping centres provide potential opportunities for retail, FMCG and telecommunications campaigns.'],
      ], note: 'Beyond Santiago, campaigns can also explore Valparaíso–Viña del Mar, Concepción and Antofagasta, depending on the target audience and available partner inventory.' }),
      cards(p, 'meas', { title: 'What Can You Measure Beyond Campaign Delivery?', leads: ['Understanding campaign delivery is only one part of measurement. The right approach depends on the objective, available data and the questions your business needs answered.'], cols: 4, cards: [
        [null, 'Campaign Delivery', 'Understand whether your campaign ran as planned through delivery and proof-of-play information supplied by media partners.'],
        [null, 'Audience and Location Insights', `Use ${L('/mw-planner', 'MW Planner')} to assess audience and location intelligence when evaluating suitable screens and environments.`],
        [null, 'Brand Perception', `Where a suitable research design and data are available, ${L('/mw-science', 'MW Science')} can support brand lift studies to evaluate changes in brand perception.`],
        [null, 'Visits and Attribution', 'Explore visit or attribution studies where relevant data partnerships and measurement conditions support them.'],
      ], note: 'Measurement options are confirmed against the campaign brief, inventory and participating data partners.' }),
      steps(p, 'flow', { title: 'One Connected Workflow from Planning to Reporting', leads: ['Moving Walls is a global OOH advertising technology company connecting planning, activation and measurement for brands, agencies and media owners.'], steps: [
        ['target', 'MW Planner', `${L('/mw-planner', 'MW Planner')} helps evaluate audience and location insights to inform campaign planning.`],
        ['bolt', 'MW Activate', `${L('/mw-activate', 'MW Activate')} supports direct and programmatic campaign activation through connected media owners and partners.`],
        ['bars', 'MW Measure', `${L('/mw-measure', 'MW Measure')} brings campaign delivery and available audience signals into a reporting view.`],
        ['layers', 'MW Science', `${L('/mw-science', 'MW Science')} supports deeper measurement approaches, including brand lift and visit studies where suitable data is available.`],
      ], after: 'Together, these capabilities help bring the key stages of a DOOH campaign into a connected workflow.' }),
    ],
    banner: ['Make Your Next Chile Campaign More Measurable', 'Start with your audience, target comunas and campaign objectives. Moving Walls can help you explore relevant media opportunities and establish a measurement approach aligned with the results you need to understand.', 'Plan a Measurable Chile Campaign', ['Explore Our Platform', '/mw-planner']],
    faqs: [
      ['What is digital out-of-home advertising in Chile?', 'Digital out-of-home advertising uses digital screens in public environments to display advertising. Campaigns can be planned around locations, audiences and available scheduling options.'],
      ['Can I target specific comunas in Santiago?', 'Yes. Campaign planning can prioritise areas such as Las Condes, Providencia, Santiago Centro or Maipú, depending on your audience and available screen inventory.'],
      ['How can I measure a DOOH campaign in Chile?', 'Campaign delivery and available audience information can be reported through partner and platform data. Brand lift or visit studies may also be evaluated where suitable data and research conditions are available.'],
      ['Can I run programmatic DOOH campaigns in Chile?', 'Programmatic activation is possible where digital inventory is connected to supported platforms and integrations. Direct buying options can also be explored through participating media owners.'],
      ['Can I include other Latin American markets in the same campaign plan?', 'Yes. Chile can be considered alongside markets such as Argentina, Peru and Colombia. Campaign scope and reporting arrangements depend on available inventory and partner coverage in each market.'],
    ],
  },
  // ---------------- Argentina ----------------
  {
    p: 'ar', slug: 'argentina', name: 'Argentina',
    h1: 'Beyond Borders: International DOOH for Argentine Agencies and Brands',
    hero: 'Taking a brand into a new market involves more than choosing a location. Agencies and advertisers need to understand local media environments, coordinate with different media owners and manage campaign delivery across countries.\n\nMoving Walls connects brands and agencies to a global OOH media network across 20+ countries, bringing campaign planning, activation and measurement together through one platform.',
    heroCta: 'Explore International Opportunities',
    card: 'Take Argentine campaigns abroad across 20+ countries, or reach audiences in Buenos Aires, Córdoba, Rosario, Mendoza and Mar del Plata.',
    seo: ['International DOOH for Argentine Brands & Agencies', 'Take Argentine campaigns abroad: plan, activate and measure DOOH across 20+ countries, or reach audiences in Buenos Aires, Córdoba and Rosario.'],
    sections: (p) => [
      cards(p, 'markets', { title: 'Take Your Campaign Beyond Argentina', leads: ['Whether you are exploring neighbouring markets or expanding into other regions, Moving Walls can help identify relevant overseas OOH opportunities.'], cols: 4, cards: [
        [null, 'Latin America', `${L('/locations/brazil', 'Brazil')}, ${L('/locations/colombia', 'Colombia')}, ${L('/locations/peru', 'Peru')}, ${L('/locations/chile', 'Chile')}, ${L('/locations/mexico', 'Mexico')} and ${L(AMERICAS, 'wider LATAM')}.`],
        [null, 'North America', `${L('/locations/united-states', 'United States')} and Canada.`],
        [null, 'Southeast Asia', `${L('/locations/singapore', 'Singapore')}, ${L('/locations/malaysia', 'Malaysia')}, ${L('/locations/thailand', 'Thailand')}, ${L('/locations/indonesia', 'Indonesia')} and the ${L('/locations/philippines', 'Philippines')}.`],
        [null, 'Middle East', `${L('/locations/uae', 'UAE')}, ${L('/locations/saudi-arabia', 'Saudi Arabia')} and ${L('/locations/qatar', 'Qatar')}.`],
        [null, 'Europe', `${L('/locations/united-kingdom', 'UK')}, ${L('/locations/germany', 'Germany')} and the ${L('/locations/netherlands', 'Netherlands')}.`],
        [null, 'Asia-Pacific', `${L('/locations/japan', 'Japan')}, ${L('/locations/south-korea', 'South Korea')}, ${L('/locations/hong-kong', 'Hong Kong')}, ${L('/locations/taiwan', 'Taiwan')} and ${L('/locations/australia', 'Australia')}.`],
        [null, 'Africa', `${L('/locations/south-africa', 'South Africa')} and ${L('/locations/africa', 'wider markets')}.`],
      ], note: 'Moving Walls supports international campaign planning across its global network. Specific market coverage and inventory are confirmed according to campaign requirements and partner availability.', cta: 'Explore All Locations', ctaHref: '/locations' }),
      cards(p, 'cities', { title: 'Reach Audiences Across Argentina’s Key Cities', cols: 3, cards: [
        [null, 'Buenos Aires', 'Argentina’s capital and largest commercial centre, with business districts, premium retail, shopping areas and busy commuter corridors.'],
        [null, 'Córdoba', 'A major regional city with a strong presence of businesses, universities, shopping centres and younger audiences.'],
        [null, 'Rosario', 'An important commercial and industrial hub, offering opportunities to reach business professionals, shoppers and local communities.'],
        [null, 'Mendoza', 'Known for its wine industry and tourism, making it a relevant market for hospitality, travel and lifestyle brands.'],
        [null, 'Mar del Plata', 'A popular coastal destination with seasonal visitors, beach tourism and leisure-focused audiences, particularly during summer.'],
      ], note: 'These cities offer different audience and location contexts for campaign planning, subject to available media inventory and local partner coverage.' }),
      steps(p, 'flow', { title: 'One Campaign. Multiple Markets. A Connected Workflow.', leads: ['Managing international campaigns can involve different media owners, buying processes, creative requirements and reporting formats. Moving Walls helps bring these activities into one connected workflow.'], steps: [
        ['search', 'Discover Opportunities', 'Use audience and location insights to evaluate potential markets and identify relevant advertising environments.'],
        ['nodes', 'Coordinate Media Partners', 'Work across different media owners and countries without managing every market through a separate campaign workflow.'],
        ['bolt', 'Adapt Campaign Delivery', 'Explore direct and programmatic buying options based on available inventory, campaign schedules and partner integrations.'],
        ['bars', 'Review Performance', 'Bring campaign delivery and available audience information together through standardised reporting.'],
      ] }),
      cards(p, 'env', { title: 'Advertising Environments Across Markets', leads: ['Your campaign requirements determine which advertising environments are most relevant. Depending on local inventory and media partnerships, opportunities may include:'], cols: 3, cards: [
        [null, 'Urban Digital Billboards', 'Reach audiences in prominent city locations and commercial districts.'],
        [null, 'Airport Environments', 'Explore advertising opportunities around international travel and passenger journeys.'],
        [null, 'Transit Networks', 'Consider metro, rail and bus environments as part of location-based planning.'],
        [null, 'Retail and Shopping Centres', 'Connect with consumers in shopping and leisure environments.'],
        [null, 'Business Districts', 'Explore opportunities to reach professionals and business audiences.'],
      ], note: 'Specific screens, formats and venues are subject to availability through local media partners.' }),
    ],
    story: { heading: 'Campaign Example: Calvin Klein in Vietnam', sub: '27 days · 230 digital screens · 39 premium locations · 363,000+ audience reached · 1.56M billable impressions. See how Calvin Klein used digital out-of-home to connect with audiences in Vietnam.', ref: CK },
    banner: ['Take Your Next Campaign Beyond Argentina', 'Whether you are testing one international market or planning across several regions, Moving Walls can help you explore media opportunities, coordinate activation and understand campaign delivery. Share your target markets and campaign objectives with our team to start planning your international DOOH strategy.', 'Book a Strategy Session', ['Talk to Our Team', FORM]],
    faqs: [
      ['How can Argentine brands explore overseas DOOH opportunities?', 'Moving Walls provides access to a global media network across 20+ countries. Our team can help identify potential markets and advertising environments based on your target audience and campaign objectives.'],
      ['Can agencies manage overseas campaigns for their clients?', 'Yes. Agencies can use Moving Walls to plan, activate and measure international DOOH campaigns through one connected platform.'],
      ['Can we run campaigns in multiple countries at the same time?', 'Yes. Campaigns can be planned across multiple markets under a coordinated workflow, subject to available inventory and local media partner support.'],
      ['How can we compare campaign performance across countries?', 'Moving Walls supports standardised campaign reporting to help review delivery and available audience information across markets. Measurement requirements should be agreed during planning.'],
      ['Can we start with a single international market?', 'Yes. You can begin with one market and consider expanding into additional countries as your campaign requirements develop.'],
      ['How do we get started?', 'Share your target countries, audience, campaign dates and objectives with our team. We can help explore the available opportunities and discuss a suitable campaign approach.'],
    ],
  },
  // ---------------- Colombia ----------------
  {
    p: 'co', slug: 'colombia', name: 'Colombia',
    h1: 'One DOOH Strategy. Four Colombian Cities. A Wider Audience.',
    hero: 'Digital Out-of-Home Advertising in Colombia, planned around audiences and locations.\n\nColombia’s cities have different commercial centres, commuter patterns and consumer environments. Reaching the right audience requires more than selecting digital screens in multiple locations. Moving Walls helps brands and agencies bring city-level planning, media activation and campaign reporting together through one connected platform, making it easier to coordinate DOOH campaigns across Colombia.',
    heroCta: 'Plan Your Colombia Campaign',
    card: 'Plan one DOOH campaign across Bogotá, Medellín, Cali and Barranquilla, with connected planning, activation and reporting.',
    seo: ['DOOH & Billboard Advertising in Colombia | Bogotá & Medellín', 'Plan one DOOH campaign across Bogotá, Medellín, Cali and Barranquilla, with audience-led planning, programmatic buying and one reporting view.'],
    sections: (p) => [
      cards(p, 'cities', { title: 'Take Your Campaign Across Colombia’s Major Cities', leads: ['A campaign targeting Bogotá may have different location priorities from one targeting Medellín, Cali or Barranquilla. Moving Walls helps you consider each city’s audience and environment within a coordinated campaign plan.'], cols: 4, cards: [
        [null, 'Bogotá', 'Colombia’s capital offers business corridors such as Calle 100 and Chicó, alongside the Zona T and Andino retail area. These locations provide relevant planning contexts for financial services, B2B campaigns and national brand launches.'],
        [null, 'Medellín', 'El Poblado, Laureles, Metro-linked commuter journeys and innovation districts offer different audience environments. These areas can be considered for technology, lifestyle, entertainment and regional retail campaigns.'],
        [null, 'Cali', 'Commercial areas in the south, shopping centres and daily commuter routes provide planning opportunities for FMCG, retail promotions and telecommunications brands.'],
        [null, 'Barranquilla', 'Coastal retail, leisure areas and port-linked business environments create opportunities for seasonal and event-led campaigns, including periods around Carnaval.'],
      ], note: 'Specific screens, formats and locations are confirmed with participating media partners based on campaign requirements and availability.' }),
      cards(p, 'aud', { title: 'Plan Around the People You Want to Reach', leads: ['The effectiveness of a location depends on the audience you want to connect with. Moving Walls helps bring audience intelligence into the planning process.'], cols: 3, cards: [
        [null, 'Urban Commuters', 'Consider weekday journeys between residential neighbourhoods and business districts, with campaign scheduling planned around relevant dayparts.'],
        [null, 'Shoppers', 'Explore shopping centres and commercial streets for product launches, retail promotions and consumer campaigns.'],
        [null, 'Business Professionals', 'Consider corporate corridors and business districts when targeting decision-makers, financial services audiences and premium consumers.'],
        [null, 'Students and Young Adults', 'University areas and entertainment districts can be relevant planning contexts for fashion, telecom, technology and entertainment brands.'],
        [null, 'Event and Travel Audiences', 'Explore campaign opportunities around conferences, sports and festival periods, subject to venue access and available inventory.'],
      ] }),
      steps(p, 'flow', { title: 'From Multiple Local Buys to One Connected Campaign', leads: ['Planning across several Colombian cities can involve different media owners, campaign schedules and reporting requirements. Moving Walls helps coordinate these activities through a connected workflow.'], steps: [
        ['target', 'MW Planner', `${L('/mw-planner', 'MW Planner')} helps compare locations, audience insights and dayparts to inform campaign planning.`],
        ['bolt', 'MW Activate', `${L('/mw-activate', 'MW Activate')} supports direct and programmatic DOOH activation through connected Colombian media partners.`],
        ['bars', 'MW Measure', `${L('/mw-measure', 'MW Measure')} brings campaign delivery and available audience signals into one reporting view across selected cities.`],
        ['layers', 'MW Studio', `${L('/mw-studio', 'MW Studio')} supports creative adaptation by location or campaign moment where inventory and partner specifications allow.`],
      ] }),
    ],
    banner: ['Build Your Next Colombia DOOH Campaign', 'Whether your objective is to reach audiences across Bogotá, expand into Medellín and Cali, or include Barranquilla in a wider campaign, Moving Walls can help bring the planning and activation requirements together. Share your target cities, audience, campaign dates and objectives. Our team can help explore available media opportunities and the right activation approach.', 'Talk to the Moving Walls Americas Team', ['Explore Our Platform', '/mw-planner']],
    faqs: [
      ['How do I plan a DOOH campaign across multiple Colombian cities?', 'Start by defining your target audience and the cities you want to reach. Moving Walls helps assess location and audience insights before coordinating activation through participating local media owners.'],
      ['What types of audiences can I reach through DOOH in Colombia?', 'Campaigns can be planned around urban commuters, shoppers, business professionals, students, young adults and event or travel audiences, depending on the selected locations and available inventory.'],
      ['Can I buy digital out-of-home advertising programmatically in Colombia?', 'Programmatic activation is possible where digital screens are connected to supported platforms and partner integrations. Direct buying options can also be explored.'],
      ['How can I measure my campaign performance?', 'Campaign reporting can include delivery and available audience information. Measurement requirements should be agreed during planning, based on the data available from participating partners.'],
      ['Can I combine Colombia with other Latin American markets?', 'Yes. Colombia can be considered alongside markets such as Peru, Chile and Argentina within a wider regional campaign plan, subject to partner coverage and inventory availability.'],
    ],
  },
]


const ONLY = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const DRY = process.argv.includes('--dry')
const faq = (list) => list.map(([question, answer]) => ({ _key: k(), question, answer }))
const tx = c.transaction()
for (const d of PAGES) {
  if (ONLY.length && !ONLY.includes(d.slug)) continue
  const ID = `location-${d.slug}`
  if (await c.fetch('count(*[_type=="location" && slug.current==$s && !(_id in [$id, "drafts." + $id])])', { s: d.slug, id: ID })) throw new Error('Already exists: ' + d.slug)
  const [title, desc] = d.seo
  const tw = px(title, 20), dw = px(desc, 14)
  console.log(`${d.slug}: title ${tw}px, description ${dw}px`)
  if (tw > 600 || dw > 960) throw new Error('SEO too wide: ' + d.slug)
  // steps() with an "after" line: swap in the variant that prints it
  const secs = d.sections(d.p).map((h) => h)
  let code = compose(d.p, secs)
  // Last embed section grey when the logos (white) follow it directly; white when a grey case study follows
  const lastGrey = !d.story
  const n = secs.length
  code = code.replace(/(\.mw-[a-z]+-[a-z]+)\{ background:(#FFFFFF|#F6F8FC) !important; \}/g, (m, cls) => {
    const i = secs.findIndex((h) => h.includes(`<section class="${cls.slice(1)}"`))
    const grey = lastGrey ? (n - 1 - i) % 2 === 0 : (n - 1 - i) % 2 === 1
    return `${cls}{ background:${grey ? '#F6F8FC' : '#FFFFFF'} !important; }`
  })
  const hero = HEROES[d.slug] ? { _type: 'image', alt: HEROES[d.slug].alt, asset: { _type: 'reference', _ref: HEROES[d.slug].asset } } : undefined
  const [bh, bs, bc, [b2t, b2h]] = d.banner
  const doc = {
    _id: `drafts.${ID}`, _type: 'location', country: d.name, slug: { _type: 'slug', current: d.slug },
    heroTitle: d.h1, fullDescription: d.hero, description: d.card,
    ...(hero ? { heroImage: hero } : {}),
    ctaButtonText: d.heroCta, showAllLocationsButton: true, contactFormUrl: FORM, isActive: true,
    sectionsPosition: 'before-faqs',
    sections: [
      { ...deEmbed, _key: k(), title: 'custom html', code },
      ...(d.story ? [{ _key: k(), _type: 'successStories', backgroundColor: 'gray', cardStyle: 'image', sectionHeading: d.story.heading, sectionSubheading: d.story.sub, stories: [{ _key: k(), _type: 'successStoryItem', contentType: 'caseStudy', caseStudyRef: { _type: 'reference', _ref: d.story.ref } }] }] : []),
      { ...logos, _key: k() },
      { _key: k(), _type: 'ctaBanner', backgroundColor: 'blue', heading: bh, subheading: bs, ctaText: bc, ctaLink: FORM, secondaryCtaText: b2t, secondaryCtaLink: b2h },
    ],
    faqs: faq(d.faqs),
    seo: { _type: 'seo', metaTitle: title, metaDescription: desc, enableKeywords: false, noIndex: false, ...(hero ? { ogImage: hero } : {}) },
  }
  if (DRY) fs.writeFileSync(`scripts/data/latam-${d.slug}.dry.html`, code)
  else tx.createOrReplace(doc)
}
if (!DRY) { await tx.commit(); console.log('Drafts created:', PAGES.filter((d) => !ONLY.length || ONLY.includes(d.slug)).map((d) => '/locations/' + d.slug).join(', ')) }
