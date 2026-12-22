// Creates the DRAFT (21 Dec 2026) of the LATAM hub page at /locations/latam from the "LATAM Landing page" Google Doc
// (1e2xyPr4wIwUoDwBb-xsVaCkBYC9gxLQmjPpHgUEO200), English. Links down to the six LATAM country pages.
// Doc copy is kept as written; additions agreed with Dg (marked [ADDED] below): country cards with cities, product
// names on the four steps, Americas stats strip, LATAM news strip, FAQs, and the two platform sections merged into one.
// Same Germany section styles and helpers as scripts/seed-latam-countries.mjs; Americas contact form on every button.
// Usage: node scripts/seed-latam-hub.mjs [--dry]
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
  [/^(mexico|brazil|argentina|chile|colombia|peru)$/i, 'pin'], [/doohmain|latinad|ecoss|adsmovil/i, 'megaphone'],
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



// ---------------- LATAM hub page ----------------
const { px } = await import('./data/location-seo-nov2026/pxwidth.mjs')
const HEROES = JSON.parse(fs.readFileSync('scripts/data/latam-heroes.json', 'utf8'))
const L = (href, text) => LINK(href, text)
const C = (slug, name) => `<a href="/locations/${slug}" style="color:inherit;text-decoration:none">${name}</a>`
const MORE = (slug, name) => `<br><a href="/locations/${slug}" style="display:inline-block;margin-top:10px;color:#2F5FE0;font-weight:600;text-decoration:none">Explore ${name} &rarr;</a>`
const NEWS = (slug, text) => `<a href="/press-news/${slug}" style="color:inherit;text-decoration:none">${text}</a>`

const d = {
  p: 'lt', slug: 'latam', name: 'Latin America',
  h1: 'OOH & DOOH Advertising Across Latin America',
  hero: 'Connecting Brands to OOH Opportunities Across LATAM\n\nDiscover, plan and activate Digital Out-of-Home (DOOH) advertising opportunities across Latin America with Moving Walls.\n\nFrom Mexico, Brazil and Argentina to Chile, Colombia and Peru, Moving Walls connects brands, agencies and media owners with DOOH opportunities through an integrated advertising technology ecosystem.\n\nSimplify media discovery, access audience intelligence and explore campaign activation opportunities across the region.',
  heroCta: 'Explore LATAM Opportunities',
  card: 'Plan OOH and DOOH across Mexico, Brazil, Argentina, Chile, Colombia and Peru from one connected platform.',
  seo: ['OOH & DOOH Advertising in Latin America | LATAM Markets', 'Plan OOH and DOOH across Mexico, Brazil, Argentina, Chile, Colombia and Peru, with audience-led planning, programmatic buying and measurement.'],
  sections: (p) => [
    // Doc: "Explore Our LATAM Presence" — [ADDED] one card per country with its main cities and a link to the country page
    cards(p, 'markets', { title: 'Explore Our LATAM Presence', leads: ['Discover advertising opportunities across key markets in Latin America.'], cols: 3, cards: [
      [null, C('mexico', 'Mexico'), `Mexico City, Monterrey, Guadalajara, Cancún and Tijuana: reach audiences across business districts, retail destinations and tourism hotspots.${MORE('mexico', 'Mexico')}`],
      [null, C('brazil', 'Brazil'), `São Paulo, Rio de Janeiro, Brasília, Belo Horizonte, Curitiba and Porto Alegre: plan DOOH through connected media partners.${MORE('brazil', 'Brazil')}`],
      [null, C('argentina', 'Argentina'), `Buenos Aires, Córdoba, Rosario, Mendoza and Mar del Plata, plus support for Argentine brands taking campaigns abroad.${MORE('argentina', 'Argentina')}`],
      [null, C('chile', 'Chile'), `Santiago’s comunas, from Las Condes and Providencia to Maipú, with campaign measurement built in.${MORE('chile', 'Chile')}`],
      [null, C('colombia', 'Colombia'), `Bogotá, Medellín, Cali and Barranquilla: one DOOH campaign with connected planning, activation and reporting.${MORE('colombia', 'Colombia')}`],
      [null, C('peru', 'Peru'), `Lima, from San Isidro and Miraflores to Lima Norte, plus Arequipa, Trujillo and Piura.${MORE('peru', 'Peru')}`],
    ], note: `Planning across North and Latin America? See ${L('/locations/americas', 'Moving Walls Americas')}.` }),
    // [ADDED] stats strip — same four figures as the Americas page
    stats(p, 'proof', { title: 'Moving Walls in Numbers', items: [['1M+', 'Screens accessible worldwide'], ['10+', 'Years of OOH technology & measurement experience'], ['7', 'Markets covered across the Americas'], ['3', 'Integrated pillars: Software, Science, Media']] }),
    // Doc: "Simplifying DOOH Across Markets" + "One Connected Platform" merged — [ADDED] product names on the steps
    steps(p, 'flow', { eyebrow: 'Simplifying DOOH Across Markets', title: 'One Connected Platform. Multiple Market Opportunities.', leads: ['Moving Walls brings media discovery, planning, activation and measurement together, helping brands and agencies navigate OOH and DOOH advertising across markets.'], steps: [
      ['search', 'Discover', `Explore DOOH inventory through a connected media ecosystem with ${L('/mw-market', 'MW Market')}.`],
      ['target', 'Plan', `Leverage audience intelligence and location insights to inform campaign planning with ${L('/mw-planner', 'MW Planner')}.`],
      ['bolt', 'Activate', `Access traditional and programmatic DOOH activation opportunities through ${L('/mw-activate', 'MW Activate')}.`],
      ['bars', 'Measure', `Understand campaign delivery and performance through the measurement capabilities of ${L('/mw-measure', 'MW Measure')}.`],
    ], after: 'Whether planning within an individual market or exploring cross-border opportunities, our technology ecosystem supports a more connected approach to OOH media transactions.' }),
    // [ADDED] LATAM news strip — LATAM press releases (Latinad/LMX one swapped for the Americas leadership news, 2026-12-21)
    cards(p, 'news', { title: 'Building the DOOH Ecosystem in Latin America', leads: ['Partnerships connecting Latin American media owners, agencies and brands to programmatic DOOH.'], cols: 2, cards: [
      ['December 2026', NEWS('doohmain-integration-programmatic-dooh-latam', 'Moving Walls Integrates with DOOHMAIN'), 'DOOHMAIN’s CMS now connects to Moving Walls’ supply-side platform, opening programmatic access to DOOH inventory in markets including Mexico, Peru and Colombia.'],
      ['September 2026', NEWS('americas-leadership-expansion', 'Moving Walls Strengthens Leadership in the Americas'), 'Mauricio Sabogal takes on the role of Head of Americas, leading business development, market expansion and strategic alliances across North and Latin America.'],
      ['October 2023', NEWS('central-de-outdoor-brazil-launches-ecoss-ooh-a-new-data-and-automation-platform-for-out-of-home-media', 'Central de Outdoor Brazil Launches ECOSS OOH'), 'Brazil’s outdoor media association launched ECOSS OOH with Adsmovil OOH, bringing data intelligence, audience measurement and automation to OOH media.'],
      ['June 2023', NEWS('adsmovil-partner-launch-automated-ooh-advertising-latin-america', 'Moving Walls and Adsmovil Partner in Latin America'), 'Adsmovil OOH launched an automated OOH advertising solution for Latin America, powered by Moving Walls technology.'],
    ] }),
  ],
  // Doc: closing CTA
  banner: ['Let’s Explore OOH Opportunities Across LATAM', 'Looking to expand your OOH and DOOH advertising presence in Latin America? Connect with Moving Walls to explore media opportunities and discuss your campaign requirements.', 'Talk to Our Team', ['Moving Walls Americas', '/locations/americas']],
  // [ADDED] FAQs
  faqs: [
    ['Which Latin American markets can I advertise in with Moving Walls?', 'Moving Walls supports OOH and DOOH campaign planning across Mexico, Brazil, Argentina, Chile, Colombia and Peru. Available formats and locations vary by market and participating media owners.'],
    ['Can I run one DOOH campaign across several LATAM countries?', 'Yes. Campaigns can be planned across multiple Latin American markets, with planning, activation and reporting brought together in one connected workflow, subject to partner coverage and inventory availability.'],
    ['Is programmatic DOOH available in Latin America?', 'Programmatic activation is available where digital screens are connected to supported platforms. Integrations such as DOOHMAIN connect Latin American media owners to programmatic demand, and direct buying options can also be explored.'],
    ['How do I choose the right cities for a LATAM campaign?', 'Start with your target audience and campaign objectives. MW Planner uses audience intelligence and location insights to compare cities, locations and dayparts before you activate.'],
    ['How is campaign performance measured across markets?', 'MW Measure brings campaign delivery and available audience signals into one reporting view. Depending on the data available, measurement can also include footfall analysis and brand lift studies.'],
    ['How do I start planning a campaign in Latin America?', 'Contact the Moving Walls Americas team with your target markets, audience, campaign dates and objectives. The team can help explore available media opportunities and the right activation approach.'],
  ],
}

const DRY = process.argv.includes('--dry')
const faq = (list) => list.map(([question, answer]) => ({ _key: k(), question, answer }))
const ID = `location-${d.slug}`
if (await c.fetch('count(*[_type=="location" && slug.current==$s && !(_id in [$id, "drafts." + $id])])', { s: d.slug, id: ID })) throw new Error('Already exists: ' + d.slug)
const [title, desc] = d.seo
const tw = px(title, 20), dw = px(desc, 14)
console.log(`${d.slug}: title ${tw}px, description ${dw}px`)
if (tw > 600 || dw > 960) throw new Error('SEO too wide')
const secs = d.sections(d.p)
let code = compose(d.p, secs)
// Last embed section grey, as the white logo strip follows it
const n = secs.length
code = code.replace(/(\.mw-[a-z]+-[a-z]+)\{ background:(#FFFFFF|#F6F8FC) !important; \}/g, (m, cls) => {
  const i = secs.findIndex((h) => h.includes(`<section class="${cls.slice(1)}"`))
  return `${cls}{ background:${(n - 1 - i) % 2 === 0 ? '#F6F8FC' : '#FFFFFF'} !important; }`
})
const hero = { _type: 'image', alt: HEROES.latam.alt, asset: { _type: 'reference', _ref: HEROES.latam.asset } }
const [bh, bs, bc, [b2t, b2h]] = d.banner
const doc = {
  _id: `drafts.${ID}`, _type: 'location', country: d.name, slug: { _type: 'slug', current: d.slug },
  heroTitle: d.h1, fullDescription: d.hero, description: d.card, heroImage: hero,
  ctaButtonText: d.heroCta, showAllLocationsButton: true, contactFormUrl: FORM, isActive: true,
  sectionsPosition: 'before-faqs',
  sections: [
    { ...deEmbed, _key: k(), title: 'custom html', code },
    { ...logos, _key: k() },
    { _key: k(), _type: 'ctaBanner', backgroundColor: 'blue', heading: bh, subheading: bs, ctaText: bc, ctaLink: FORM, secondaryCtaText: b2t, secondaryCtaLink: b2h },
  ],
  faqs: faq(d.faqs),
  seo: { _type: 'seo', metaTitle: title, metaDescription: desc, enableKeywords: false, noIndex: false, ogImage: hero },
}
if (DRY) { fs.writeFileSync('scripts/data/latam-hub.dry.html', code); console.log('dry run written') }
else { await c.createOrReplace(doc); console.log('Draft created: /locations/' + d.slug) }
