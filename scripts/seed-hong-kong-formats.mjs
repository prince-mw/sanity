// Creates DRAFT Hong Kong format pages from the "Hong kong - Formate Landing pages" Google Doc (Safwaan "good to go", 25-26 Nov 2026):
//   /locations/hong-kong/high-speed-rail-advertising, /locations/hong-kong/bus-advertising, /locations/hong-kong/led-billboard-advertising
// plus a draft of the Hong Kong country page with a "formats" heading over the new cards.
// Per Dg (26 Nov): pages sit under /locations/hong-kong; "bus stop screens" wording (the Asiaray screens are at bus stops,
// not on buses); internal doc notes removed; the three pages link to each other; HongKongContact Zoho form.
// Inventory checked against the "Hong Kong" tab of the TTD inventory sheet: 10 HSR screens (B1 x3, B2 x6, G x1),
// 19 bus stop locations in 8 districts, 7 LED billboards. No Hong Kong case studies exist yet, so no "See the Proof".
// Photos: Asiaray site photos from the inventory sheet (LED billboards, bus stops) + CC0 Wikimedia Commons photo of
// West Kowloon Station ("HK West Kowloon Station B3 visitors March 2025 R12S.jpg", date stamp cropped off).
// Usage: node scripts/seed-hong-kong-formats.mjs <photo folder>
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG_DIR = process.argv[2]
if (!IMG_DIR) { console.error('Pass the photo folder'); process.exit(1) }
const HK = 'ef785421-304f-47ab-b346-567aed0d4a4e'
const FORM = 'https://forms.zohopublic.com/movingwallsholdingpteltd/form/HongKongContact/formperma/83DCjwTcLdzOxQIBZ4xcxIuuKJOqUZiFlegQY-Ex9Uc'
const SA = 'b4dc7c56-1d98-435b-b721-bb64196ca058'
const SITE = 'https://www.movingwalls.com'
const URLS = {
  hk: `${SITE}/locations/hong-kong`,
  mtr: `${SITE}/hong-kong-mrt-advertising`,
  hsr: `${SITE}/locations/hong-kong/high-speed-rail-advertising`,
  bus: `${SITE}/locations/hong-kong/bus-advertising`,
  led: `${SITE}/locations/hong-kong/led-billboard-advertising`,
  science: `${SITE}/mw-science`,
}

// file, crop (optional), source
const ASIARAY = { name: 'asiaray', id: 'Moving Walls Hong Kong inventory sheet (Asiaray site photos)' }
const PHOTOS = {
  'led-hangseng': ['hangseng.png', null, ASIARAY],
  'led-emperor': ['emperor.png', null, ASIARAY],
  'led-worldwide': ['worldwide.png', null, ASIARAY],
  'led-lyndhurst': ['lyndhurst.png', null, ASIARAY],
  'led-lfg': ['lfg.png', null, ASIARAY],
  'bus-prince-edward': ['bus/peaT.img', null, ASIARAY],
  'bus-mong-kok': ['bus/sintatT.img', null, ASIARAY],
  'bus-tst-temple': ['bus/templeP.img', null, ASIARAY],
  'bus-tsuen-wan': ['bus/thrT.img', null, ASIARAY],
  'bus-tst': ['bus_tst_p.img', null, ASIARAY],
  'hsr-station': ['wks.jpg', { left: 0, top: 0, width: 1920, height: 1300 }, { name: 'wikimedia-commons', id: 'File:HK West Kowloon Station B3 visitors March 2025 R12S.jpg', url: 'https://commons.wikimedia.org/wiki/File:HK_West_Kowloon_Station_B3_visitors_March_2025_R12S.jpg' }],
}

const sa = await c.getDocument(SA)
const saCode = sa.sections.find((s) => s._type === 'customEmbed').code
const embedBase = sa.sections.find((s) => s._type === 'customEmbed')
const hk = (await c.getDocument('drafts.' + HK)) || (await c.getDocument(HK))
const logos = hk.sections.find((s) => s._type === 'logoCarousel')

let n = 0
const key = () => `hk${(n++).toString(36)}${Math.random().toString(36).slice(2, 7)}`

const uploaded = {}
for (const [name, [file, crop, source]] of Object.entries(PHOTOS)) {
  let img = sharp(path.join(IMG_DIR, file))
  if (crop) img = img.extract(crop)
  const buf = await img.resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  uploaded[name] = await c.assets.upload('image', buf, { filename: `hong-kong-${name}.webp`, source })
}
const ref = (name, alt) => ({ _type: 'image', asset: { _type: 'reference', _ref: uploaded[name]._id }, ...(alt ? { alt } : {}) })

const styleOf = (code, cls, prefix) => {
  const i = code.indexOf(`<section class="${cls}">`)
  if (i < 0) throw new Error('No style for ' + cls)
  const s = code.slice(code.indexOf('<style>', i), code.indexOf('</style>', i) + 8)
  return s.replace(new RegExp(cls.replace(/-[a-z]+$/, '-'), 'g'), `mw-${prefix}-`)
}
const ICON = {
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  train: '<rect x="5" y="3" width="14" height="14" rx="3"/><line x1="5" y1="11" x2="19" y2="11"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M8 21l2-4"/><path d="M16 21l-2-4"/>',
  mall: '<path d="M6 8V6a6 6 0 0 1 12 0v2"/><rect x="3" y="8" width="18" height="13" rx="2"/><line x1="3" y1="13" x2="21" y2="13"/>',
  repeat: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  map: '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
  chart: '<line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="11" width="3" height="7"/><rect x="11" y="7" width="3" height="11"/><rect x="16" y="13" width="3" height="5"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/>',
  harbour: '<path d="M2 20c2 0 2-1.5 4-1.5S8 20 10 20s2-1.5 4-1.5S16 20 18 20s2-1.5 4-1.5"/><path d="M4 16V8l4-3 4 3v8"/><path d="M14 16V4h6v12"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
}
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
const esc = (s) => s.replace(/&(?![a-z]+;)/g, '&amp;')
const head = (page, title) => `<!--\n  Moving Walls — ${page} Location Page: "${title}"\n-->`
const PAL = '--ink:#101828; --muted:#5B6472; --blue:#2F5FE0; --blue-dark:#1E3FA8; --blue-tint:#EAF0FE; --line:#E2E6ED;'
const pad = (cls) => `
    .${cls}{ ${PAL} padding:clamp(40px,6vw,72px) 16px; box-sizing:border-box; }
    .${cls} *{ box-sizing:border-box; }
    @media (min-width:640px){ .${cls}{ padding-left:24px; padding-right:24px; } }
    @media (min-width:1024px){ .${cls}{ padding-left:32px; padding-right:32px; } }`
// Popup button (plain Zoho link; the site's custom-embed handler opens it in the shared form popup)
const btnCss = (cls) => `
    .${cls}__btn{ display:inline-flex; align-items:center; gap:10px; background:var(--blue); color:#FFFFFF !important; font-size:15.5px; font-weight:700; padding:14px 26px; border-radius:10px; text-decoration:none !important; transition:background .2s; }
    .${cls}__btn:hover{ background:var(--blue-dark); }
    .${cls}__btn svg{ width:18px !important; height:18px !important; }
    .${cls}__cta{ text-align:center; margin-top:28px; }`
const button = (cls, text) => `<div class="${cls}__cta"><a class="${cls}__btn" href="${FORM}" target="_blank" rel="noopener">${esc(text)} ${ARROW}</a></div>`

// Key figures strip
const statsSection = (p, page, title, items) => `${head(page, title)}
<section class="mw-${p}-stats">
  <style>${pad(`mw-${p}-stats`)}
    .mw-${p}-stats{ background:#F6F8FC; }
    .mw-${p}-stats__container{ max-width:1080px; margin:0 auto; }
    .mw-${p}-stats__title{ font-size:clamp(24px,3vw,30px); font-weight:800; color:var(--ink) !important; margin:0 0 22px; text-align:center; }
    .mw-${p}-stats__grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:18px; }
    .mw-${p}-stats__item{ background:#FFFFFF; border:1px solid var(--line); border-radius:16px; padding:24px 20px; text-align:center; box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-stats__value{ display:block; font-size:clamp(28px,3.6vw,38px); font-weight:800; line-height:1.1; color:var(--blue) !important; }
    .mw-${p}-stats__label{ display:block; font-size:15px; line-height:1.5; color:var(--muted) !important; margin-top:8px; }
  </style>
  <div class="mw-${p}-stats__container">
    <h2 class="mw-${p}-stats__title">${esc(title)}</h2>
    <div class="mw-${p}-stats__grid">${items.map(([v, l]) => `
      <div class="mw-${p}-stats__item"><span class="mw-${p}-stats__value">${esc(v)}</span><span class="mw-${p}-stats__label">${esc(l)}</span></div>`).join('')}
    </div>
  </div>
</section>`

// "Why advertise" cards (South Africa media-card style) with an optional line underneath
const cardsSection = (p, page, title, cards, after = '') => `${head(page, title)}
<section class="mw-${p}-media">
  ${styleOf(saCode, 'mw-za-media', p).replace('</style>', `  .mw-${p}-media__after{ max-width:860px; margin:28px auto 0; text-align:center; font-size:16px; line-height:1.7; color:var(--muted) !important; }\n    .mw-${p}-media__after a{ color:#2F5FE0 !important; font-weight:600; }\n  </style>`)}
  <div class="mw-${p}-media__container">
    <div class="mw-${p}-media__intro">
      <h2 class="mw-${p}-media__title">${esc(title)}</h2>
    </div>
    <div class="mw-${p}-media__grid">${cards.map(([icon, h, t]) => `
      <div class="mw-${p}-media__card">
        <span class="mw-${p}-media__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[icon]}</svg></span>
        <h3>${esc(h)}</h3>
        <p>${esc(t)}</p>
      </div>`).join('')}
    </div>${after ? `\n    <p class="mw-${p}-media__after">${after}</p>` : ''}
  </div>
</section>`

// Left-aligned inventory table + note + button
const tableSection = (p, page, title, intro, header, rows, note, cta) => `${head(page, title)}
<section class="mw-${p}-table">
  <style>${pad(`mw-${p}-table`)}
    .mw-${p}-table{ background:#FFFFFF; }
    .mw-${p}-table__container{ max-width:1080px; margin:0 auto; }
    .mw-${p}-table__title{ font-size:clamp(28px,4vw,38px); font-weight:800; line-height:1.15; color:var(--ink) !important; margin:0 0 12px; text-align:center; }
    .mw-${p}-table__intro{ font-size:16.5px; line-height:1.7; color:var(--muted) !important; margin:0 auto 28px; text-align:center; max-width:760px; }
    .mw-${p}-table__wrap{ border:1px solid var(--line); border-radius:16px; overflow-x:auto; box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-table table{ width:100%; border-collapse:collapse; min-width:560px; }
    .mw-${p}-table th{ background:var(--blue-tint); color:var(--ink) !important; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; text-align:left; padding:14px 18px; }
    .mw-${p}-table td{ font-size:15.5px; line-height:1.55; color:var(--muted) !important; text-align:left; padding:14px 18px; border-top:1px solid var(--line); vertical-align:top; }
    .mw-${p}-table td:first-child{ color:var(--ink) !important; font-weight:600; }
    .mw-${p}-table__note{ font-size:15px; line-height:1.65; color:var(--muted) !important; margin:18px auto 0; text-align:center; max-width:820px; }
    @media (max-width:600px){ .mw-${p}-table th, .mw-${p}-table td{ padding:12px 12px; font-size:14px; } }${btnCss(`mw-${p}-table`)}
  </style>
  <div class="mw-${p}-table__container">
    <h2 class="mw-${p}-table__title">${esc(title)}</h2>
    ${intro ? `<p class="mw-${p}-table__intro">${esc(intro)}</p>` : ''}
    <div class="mw-${p}-table__wrap">
      <table>
        <thead><tr>${header.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r) => `\n          <tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
    ${note ? `<p class="mw-${p}-table__note">${esc(note)}</p>` : ''}
    ${cta ? button(`mw-${p}-table`, cta) : ''}
  </div>
</section>`

// Cards of tick lists; each block = [title, lead, items (strings, "Bold: rest" splits into bold lead-in)]
const listsSection = (p, page, blocks, bg = '#F6F8FC') => `${head(page, blocks.map((b) => b[0]).join(' / '))}
<section class="mw-${p}-lists">
  <style>${pad(`mw-${p}-lists`)}
    .mw-${p}-lists{ background:${bg}; }
    .mw-${p}-lists__grid{ max-width:1280px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:22px; }
    .mw-${p}-lists__card{ background:#FFFFFF; border:1px solid var(--line); border-radius:16px; padding:clamp(24px,3vw,36px); box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-lists__card h2{ font-size:clamp(22px,2.6vw,28px); font-weight:800; line-height:1.2; color:var(--ink) !important; margin:0 0 8px; }
    .mw-${p}-lists__lead{ font-size:15.5px; line-height:1.65; color:var(--muted) !important; margin:0 0 14px; }
    .mw-${p}-lists__card ul{ list-style:none; margin:0; padding:0; }
    .mw-${p}-lists__card li{ display:flex; gap:12px; align-items:flex-start; font-size:15.5px; line-height:1.55; color:var(--muted) !important; padding:9px 0; border-top:1px solid var(--line); }
    .mw-${p}-lists__card li:first-child{ border-top:0; }
    .mw-${p}-lists__card li strong{ color:var(--ink) !important; }
    .mw-${p}-lists__card li a{ color:var(--blue) !important; font-weight:600; text-decoration:none; }
    .mw-${p}-lists__card li a:hover{ text-decoration:underline; }
    .mw-${p}-lists__tick{ flex:0 0 24px; width:24px !important; height:24px !important; border-radius:50%; background:var(--blue-tint); color:var(--blue); display:flex; align-items:center; justify-content:center; margin-top:1px; }
    .mw-${p}-lists__tick svg{ width:13px !important; height:13px !important; }
  </style>
  <div class="mw-${p}-lists__grid">${blocks.map(([title, lead, items]) => `
    <div class="mw-${p}-lists__card">
      <h2>${esc(title)}</h2>${lead ? `\n      <p class="mw-${p}-lists__lead">${esc(lead)}</p>` : ''}
      <ul>${items.map((t) => `\n        <li><span class="mw-${p}-lists__tick" aria-hidden="true">${TICK}</span><span>${t.startsWith('<') ? t : esc(t).replace(/^([^:]{2,60}):\s/, '<strong>$1:</strong> ')}</span></li>`).join('')}
      </ul>
    </div>`).join('')}
  </div>
</section>`

// Numbered "From Planning to Measurement" steps
const stepsSection = (p, page, title, steps) => `${head(page, title)}
<section class="mw-${p}-steps">
  <style>${pad(`mw-${p}-steps`)}
    .mw-${p}-steps{ background:#FFFFFF; }
    .mw-${p}-steps__container{ max-width:1280px; margin:0 auto; }
    .mw-${p}-steps__title{ font-size:clamp(28px,4vw,38px); font-weight:800; line-height:1.15; color:var(--ink) !important; margin:0 0 28px; text-align:center; }
    .mw-${p}-steps__grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:20px; counter-reset:step; }
    .mw-${p}-steps__item{ border:1px solid var(--line); border-radius:16px; padding:26px 22px; background:#FFFFFF; box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-steps__num{ display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:50%; background:var(--blue); color:#FFFFFF !important; font-weight:800; font-size:16px; margin-bottom:14px; }
    .mw-${p}-steps__item h3{ font-size:19px; font-weight:800; color:var(--ink) !important; margin:0 0 6px; }
    .mw-${p}-steps__item p{ font-size:15.5px; line-height:1.6; color:var(--muted) !important; margin:0; }
  </style>
  <div class="mw-${p}-steps__container">
    <h2 class="mw-${p}-steps__title">${esc(title)}</h2>
    <div class="mw-${p}-steps__grid">${steps.map(([h, t], i) => `
      <div class="mw-${p}-steps__item"><span class="mw-${p}-steps__num">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></div>`).join('')}
    </div>
  </div>
</section>`

// MW Science block (paragraph + link, optional service groups)
const scienceSection = (p, page, text, groups = []) => `${head(page, 'Go Beyond Campaign Measurement with MW Science')}
<section class="mw-${p}-sci">
  <style>${pad(`mw-${p}-sci`)}
    .mw-${p}-sci{ background:linear-gradient(135deg,#0B1F5C 0%,#1E3FA8 100%); }
    .mw-${p}-sci__container{ max-width:1080px; margin:0 auto; text-align:center; }
    .mw-${p}-sci__title{ font-size:clamp(26px,3.6vw,36px); font-weight:800; line-height:1.2; color:#FFFFFF !important; margin:0 0 14px; }
    .mw-${p}-sci__text{ font-size:17px; line-height:1.7; color:#D6E0FB !important; margin:0 auto 22px; max-width:760px; }
    .mw-${p}-sci__link{ display:inline-flex; align-items:center; gap:8px; color:#FFFFFF !important; font-weight:700; text-decoration:none !important; border:2px solid rgba(255,255,255,.4); padding:12px 22px; border-radius:10px; }
    .mw-${p}-sci__link:hover{ background:rgba(255,255,255,.1); }
    .mw-${p}-sci__link svg{ width:18px !important; height:18px !important; }
    .mw-${p}-sci__grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:18px; margin:32px 0 28px; text-align:left; }
    .mw-${p}-sci__group{ background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.16); border-radius:14px; padding:22px; }
    .mw-${p}-sci__group h3{ font-size:17px; font-weight:800; color:#FFFFFF !important; margin:0 0 10px; }
    .mw-${p}-sci__group ul{ margin:0; padding-left:18px; }
    .mw-${p}-sci__group li{ font-size:15px; line-height:1.7; color:#D6E0FB !important; }
  </style>
  <div class="mw-${p}-sci__container">
    <h2 class="mw-${p}-sci__title">Go Beyond Campaign Measurement with MW Science</h2>
    <p class="mw-${p}-sci__text">${esc(text)}</p>${groups.length ? `
    <div class="mw-${p}-sci__grid">${groups.map(([h, items]) => `
      <div class="mw-${p}-sci__group"><h3>${esc(h)}</h3><ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}
    </div>` : ''}
    <a class="mw-${p}-sci__link" href="${URLS.science}">Explore MW Science ${ARROW}</a>
  </div>
</section>`

const link = (href, text) => `<a href="${href}">${esc(text)}</a>`
const embed = (parts) => ({ ...embedBase, _key: key(), code: parts.join('\n\n') })
const faq = (list) => list.map(([question, answer]) => ({ _key: key(), question, answer }))
const banner = (heading, subheading) => ({ _key: key(), _type: 'ctaBanner', backgroundColor: 'blue', heading, subheading, ctaText: 'Get a Hong Kong Media Plan', ctaLink: FORM })
const seo = (metaTitle, metaDescription, img) => {
  const t = px(metaTitle, 20), d = px(metaDescription, 14)
  if (t > 600 || d > 960) throw new Error(`SEO too wide (${t}px / ${d}px): ${metaTitle}`)
  console.log(`  title ${t}px, desc ${d}px: ${metaTitle}`)
  return { _type: 'seo', metaTitle, metaDescription, enableKeywords: false, noIndex: false, ogImage: ref(img) }
}
const cityDoc = (slug, order, fields) => ({
  _id: `drafts.city-hong-kong-${slug}`,
  _type: 'locationCity',
  country: { _type: 'reference', _ref: HK },
  slug: { _type: 'slug', current: slug },
  order,
  isActive: true,
  showAllLocationsButton: true, // "Back to Hong Kong"
  contactFormUrl: FORM,
  ctaButtonText: 'Get a Hong Kong Media Plan',
  sectionsPosition: 'before-faqs',
  ...fields,
})
const gallery = (items) => items.map(([name, location, description, img, alt]) => ({ _key: key(), name, location, description, image: ref(img, alt) }))
const STEPS = (a, b, c2, d) => [['Explore', a], ['Plan', b], ['Manage', c2], ['Measure', d]]

// ---------- High-speed rail ----------
console.log('High-speed rail')
const P1 = 'High-Speed Rail Advertising'
const hsr = cityDoc('high-speed-rail-advertising', 1, {
  city: 'High-Speed Rail Advertising',
  heroTitle: 'High-Speed Rail Advertising in Hong Kong',
  heroSubtitle: 'Reach Travellers Between Hong Kong and Mainland China',
  heroImage: ref('hsr-station', 'Travellers queuing in the departures area of Hong Kong West Kowloon Station'),
  description: 'Screens in West Kowloon station: ticketing concourse, arrival hall and the Elements entrance.',
  fullDescription: "Looking for high-speed rail advertising in Hong Kong that reaches travellers at both ends of the journey?\n\nMoving Walls gives agencies and brands access to digital out-of-home (DOOH) screens inside Hong Kong's West Kowloon high-speed rail station: the ticketing concourse, the arrival hall and the retail entrance.\n\nTravellers pass these screens as they buy tickets, wait to board and step off the train, so your message reaches them at the start and end of every journey. Plan by area, buy programmatically and get clearer visibility into delivery and performance.",
  sections: [
    embed([
      statsSection('hsr', P1, 'Key Figures', [['3', 'Station levels: B1, B2 and G'], ['6 AM to midnight', 'Daily screen hours'], ['15-second', 'Spots']]),
      cardsSection('hsr', P1, 'Why Advertise at the High-Speed Rail Station?', [
        ['route', 'Reach travellers at both ends of the journey', 'Departure screens catch people before they board, and arrival screens catch them as they step off the train.'],
        ['clock', 'Time to take it in', 'The ticketing area is where travellers queue, buy tickets and wait, so your message has time to land.'],
        ['train', 'A link to mainland China', "The station is Hong Kong's high-speed rail terminus, which suits brands speaking to people travelling between Hong Kong and mainland China."],
        ['mall', 'Close to the point of purchase', 'The Level G screen sits at the entrance to Elements shopping, so retail and dining brands reach shoppers as they walk in.'],
      ], `<strong>Best for:</strong> brands targeting travellers between Hong Kong and mainland China, retail and dining brands, and agencies building a Hong Kong plan across ${link(URLS.mtr, 'MTR')}, ${link(URLS.bus, 'bus')} and ${link(URLS.led, 'LED')}.`),
      tableSection('hsr', P1, 'High-Speed Rail Advertising Locations in Hong Kong', '', ['Zone', 'Level', 'Best for', 'Creative size (px)'], [
        ['Ticketing Concourse (Departures Hall)', 'B1', 'Reaching travellers before they board', '768 × 1344'],
        ['Arrival Hall', 'B2', 'Reaching visitors the moment they arrive', '768 × 1152 or 768 × 960, by screen'],
        ['Elements Entrance from the station', 'G', 'Retail, dining and shopping-led brands', '576 × 960'],
      ], 'All screens are portrait digital LED. Spots run for 15 seconds, from 6 AM to midnight.', 'Get a Hong Kong Media Plan'),
      listsSection('hsr', P1, [
        ['Station Zones in Detail', '', [
          'Ticketing Concourse, Level B1: ticketing area LEDs in the Departures Hall, built for travellers who are buying tickets and heading for the platforms.',
          'Arrival Hall, Level B2: several portrait placements in the Arrival Hall, seen by travellers as they arrive at the station.',
          'Elements Entrance, Level G: portrait LED at the entrance from the station to Elements shopping, where visitors step from the station into retail.',
        ]],
        ['Types of High-Speed Rail Advertising Formats', '', ['Ticketing area LED screens', 'Arrival hall portrait screens', 'Station retail entrance screens']],
      ]),
      stepsSection('hsr', P1, 'From Planning to Measurement', STEPS('Find the station zones that fit your campaign.', 'Build around your audience, dates and budget.', 'Keep activity organised across the zones you pick.', 'Get clearer visibility into delivery and performance.')),
      listsSection('hsrw', P1, [
        ['Why Choose Moving Walls?', "Booking station media shouldn't mean chasing separate owners for each level. Moving Walls puts the ticketing concourse, arrival hall and retail entrance in one place, so you can plan the whole station together. With Moving Walls, you can:", [
          'Access the ticketing concourse, arrival hall and retail entrance', 'Plan by zone or by audience', 'Buy programmatically and adjust during the campaign', 'Combine the station with MTR, bus and LED in one plan', 'Get clearer visibility into delivery and performance',
        ]],
        ['Explore More Advertising in Hong Kong', 'Pair the station with other formats so your message follows travellers across the city.', [
          link(URLS.hk, 'Hong Kong DOOH overview'), link(URLS.mtr, 'MTR advertising in Hong Kong'), link(URLS.bus, 'Bus advertising in Hong Kong'), link(URLS.led, 'LED billboards in Hong Kong'),
        ]],
      ], '#FFFFFF'),
      scienceSection('hsr', P1, 'MW Science uses audience, location and consumer data to show how a station campaign shapes brand perception and behaviour.', [
        ['Understand your audience', ['Brand Lift Studies', 'Brand Health Tracking', 'Brand Perception & Awareness', 'Usage & Attitude Research']],
        ['Understand the customer journey', ['Consumer Purchase Journey Research', 'In-Home Placement Tests', 'Mystery Shopper Audits']],
        ['Test before you scale', ['Concept, Product & Package Testing']],
      ]),
    ]),
    { ...logos, _key: key() },
    banner('Plan Your High-Speed Rail Advertising Campaign in Hong Kong', "Tell us your audience, dates and budget. We'll come back with a plan across the station, MTR, bus and LED, and the reporting to show what it delivered."),
  ],
  faqs: faq([
    ['Where in the station can I advertise?', 'In three zones: the ticketing concourse on Level B1, the arrival hall on Level B2 and the entrance to Elements shopping on Level G.'],
    ['What creative format do I need?', 'Portrait creative in 15-second spots. The size depends on the zone: 768 × 1344 px in the ticketing concourse, 768 × 1152 or 768 × 960 px in the arrival hall and 576 × 960 px at the Elements entrance.'],
    ['What hours do the screens run?', 'From 6 AM to midnight, every day.'],
    ['Can I buy high-speed rail advertising programmatically?', 'Yes. The screens are available through programmatic deals, so you can plan by zone and adjust during the campaign.'],
    ['Can I reach visitors from mainland China?', "The station is Hong Kong's high-speed rail terminus, so it suits brands that want to reach people travelling between Hong Kong and mainland China. Tell us your audience and we'll recommend the right zones."],
    ['Can I combine the station with MTR, bus and LED?', 'Yes. You can plan the station together with MTR, bus and LED placements and manage them in one workflow.'],
    ['How much does it cost?', 'Pricing depends on the zones, format and campaign length. Tell us your audience and dates, and our team will come back with a plan and rates.'],
  ]),
  seo: seo('High-Speed Rail Advertising in Hong Kong | West Kowloon', 'Reach travellers between Hong Kong and mainland China on DOOH screens in West Kowloon station: ticketing concourse, arrival hall and retail entrance.', 'hsr-station'),
})

// ---------- Bus ----------
console.log('Bus')
const P2 = 'Bus Advertising'
const bus = cityDoc('bus-advertising', 2, {
  city: 'Bus Advertising',
  heroTitle: 'Bus Advertising in Hong Kong',
  heroSubtitle: 'Reach Hong Kong Where People Live and Commute',
  heroImage: ref('bus-prince-edward', 'Digital advertising screens at a bus stop outside Allied Plaza, Prince Edward, Hong Kong'),
  description: 'Digital bus stop screens at 19 locations in 8 districts, from Kowloon to the New Territories.',
  fullDescription: 'Looking for bus advertising in Hong Kong that reaches people where they live and shop?\n\nHong Kong runs on public transport, and buses carry people through the neighbourhoods where they live, shop and work. Moving Walls gives agencies and brands access to digital out-of-home (DOOH) bus stop screens across 19 locations in 8 districts, from Tsim Sha Tsui and Mong Kok to Sha Tin, Tsuen Wan and Tai Po.\n\nPlan by area, buy programmatically, and see what your campaign delivered.',
  billboardsHeading: 'Bus Stop Screens Across Hong Kong',
  highVisibilityBillboards: gallery([
    ['Mong Kok Sin Tat', 'Mong Kok, Kowloon', 'Digital portrait bus stop screens, 1080 × 1920 px', 'bus-mong-kok', 'Digital advertising screens at a Mong Kok bus stop'],
    ['Tsim Sha Tsui', 'Yau Tsim Mong, Kowloon', 'Our largest bus stop location', 'bus-tst', 'Row of digital bus stop screens in Tsim Sha Tsui'],
    ['TST Temple', 'Tsim Sha Tsui, Kowloon', 'Digital portrait bus stop screens, 1080 × 1920 px', 'bus-tst-temple', 'Three digital advertising screens at a Tsim Sha Tsui bus stop'],
    ['Tsuen Wan Tai Ho Road', 'Tsuen Wan, New Territories', 'Digital portrait bus stop screens, 1080 × 1920 px', 'bus-tsuen-wan', 'Digital advertising screens at a bus stop on Tai Ho Road, Tsuen Wan'],
  ]),
  sections: [
    embed([
      statsSection('bus', P2, 'Key Figures', [['19', 'Bus stop locations'], ['8', 'Districts'], ['5 AM to 1 AM', 'Daily screen hours']]),
      cardsSection('bus', P2, 'Why Advertise on Bus Stop Screens in Hong Kong?', [
        ['repeat', 'Daily frequency at scale', 'Residents and commuters pass the same bus stops day after day, which builds frequency.'],
        ['pin', 'Deep Kowloon coverage', 'Nine of the 19 locations sit in Yau Tsim Mong, covering Tsim Sha Tsui, Jordan, Mong Kok and Prince Edward.'],
        ['map', 'Reach beyond the centre', "Screens in Wong Tai Sin, Tsuen Wan, Sha Tin, Sham Shui Po, Sai Kung, Kwai Tsing and Tai Po reach residential districts that central-business-district formats don't."],
        ['chart', 'Measurable performance', 'Get clearer visibility into campaign delivery and performance.'],
      ], `Bus works well alongside ${link(URLS.mtr, 'MTR advertising')} and ${link(URLS.led, 'LED billboards')} in the same plan.`),
      tableSection('bus', P2, 'Bus Advertising Locations Across Hong Kong', '', ['Region', 'District', 'Locations'], [
        ['Kowloon', 'Yau Tsim Mong (9)', 'Tsim Sha Tsui, TST Temple, Jordan, Yau Ma Tei, Mong Kok Bank Centre, Mong Kok Park Avenue, Mong Kok Sin Tat, Prince Edward Allied Plaza, Prince Edward Police Station'],
        ['Kowloon', 'Wong Tai Sin (2)', 'San Po Kong, Wong Tai Sin'],
        ['Kowloon', 'Sham Shui Po (1)', 'Cheung Sha Wan Plaza'],
        ['New Territories', 'Sha Tin (2)', 'Sha Tin City Hall, Ma On Shan'],
        ['New Territories', 'Tsuen Wan (2)', 'Tsuen Wan Citistore, Tsuen Wan Tai Ho Road'],
        ['New Territories', 'Kwai Tsing (1)', 'Kwai Fong'],
        ['New Territories', 'Sai Kung (1)', 'Tseung Kwan O (Hang Hau)'],
        ['New Territories', 'Tai Po (1)', 'Tai Po'],
      ], 'Nine of the 19 locations are in Yau Tsim Mong, so a Kowloon brief is easy to cover from one list. For wider reach, add the New Territories districts to the same campaign.', 'Get a Hong Kong Media Plan'),
      listsSection('bus', P2, [
        ['Where to Start', 'For a Kowloon-focused campaign, begin with these three areas, then add Sha Tin, Tsuen Wan or Wong Tai Sin for wider reach.', [
          'Tsim Sha Tsui: our largest bus stop location, with a landmark LED billboard in the same area.',
          'Mong Kok: three bus stop locations, plus an LED at Mongkok New Town Mall.',
          'Prince Edward: two bus stop locations, at Allied Plaza and the Police Station.',
        ]],
        ['Screen Specifications', '', ['Format: digital portrait bus stop screens, 1080 × 1920 px', 'Spot length: 15 seconds', 'Screen hours: 5 AM to 1 AM', 'Buying: programmatic']],
        ['Best For', '', ['Mass reach and daily frequency across Kowloon', 'Neighbourhood and district targeting beyond the central business districts', 'Retail, food, telecom and service brands that want to be close to where people shop and commute', 'Always-on campaigns that need steady, repeat exposure']],
      ]),
      stepsSection('bus', P2, 'From Planning to Measurement', STEPS('Choose districts and locations that fit your audience.', 'Build the campaign around your objectives, locations and budget.', 'Keep activity organised across all your selected screens.', 'Get clearer visibility into delivery and performance.')),
      listsSection('busw', P2, [
        ['Why Choose Moving Walls?', "Finding the right screens shouldn't mean knowing which district each one sits in. Moving Walls puts Hong Kong's bus stop screens on one platform, so you can plan by district in one place. With Moving Walls, you can:", [
          'Access 19 locations across 8 districts', 'Filter to Kowloon or any district', 'Buy programmatically and adjust during the campaign', 'Reach commuters and neighbourhood shoppers', 'Get clearer visibility into delivery and performance',
        ]],
        ['Explore More Advertising in Hong Kong', 'Add other formats to your bus plan, with reporting in one place:', [
          `${link(URLS.mtr, 'MTR advertising')} for everyday journeys across the network`,
          `${link(URLS.led, 'LED billboard advertising')} in Central, Wan Chai, Causeway Bay, Tsim Sha Tsui and Mong Kok`,
          `${link(URLS.hsr, 'High-speed rail advertising')} at West Kowloon`,
          link(URLS.hk, 'All Hong Kong DOOH'),
        ]],
      ], '#FFFFFF'),
      scienceSection('bus', P2, 'MW Science uses audience, location and consumer data to show how OOH shapes brand perception and behaviour.'),
    ]),
    { ...logos, _key: key() },
    banner('Plan Your Bus Advertising Campaign in Hong Kong', "Tell us your audience, districts and budget. We'll come back with a plan across bus, MTR and LED, and the reporting to show what it delivered."),
  ],
  faqs: faq([
    ['Where can I book bus advertising in Hong Kong?', 'Moving Walls offers digital bus stop screens across 19 locations in 8 districts, from Kowloon to the New Territories.'],
    ['Which districts are covered?', 'Yau Tsim Mong (Tsim Sha Tsui, Jordan, Mong Kok and Prince Edward), Wong Tai Sin, Sham Shui Po, Sha Tin, Tsuen Wan, Kwai Tsing, Sai Kung and Tai Po.'],
    ['Can I buy bus advertising programmatically?', 'Yes. Bus stop screens are available through programmatic deals, so you can plan by area and adjust during the campaign.'],
    ['What creative format do I need?', 'Portrait creative at 1080 × 1920 px, in 15-second spots.'],
    ['What hours do the screens run?', 'From 5 AM to 1 AM.'],
    ['Can I combine bus with MTR or LED billboards?', 'Yes. You can plan bus, MTR and LED sites in one campaign and manage them together.'],
    ['How do I get pricing?', 'Tell us your districts, dates and budget, and our team will come back with a plan and a quote.'],
  ]),
  seo: seo('Bus Advertising in Hong Kong | Digital Bus Stop Screens', 'Book digital bus stop screens at 19 locations in 8 Hong Kong districts, from Tsim Sha Tsui and Mong Kok to Sha Tin and Tsuen Wan, all in one plan.', 'bus-prince-edward'),
})

// ---------- LED billboards ----------
console.log('LED billboards')
const P3 = 'LED Billboard Advertising'
const led = cityDoc('led-billboard-advertising', 3, {
  city: 'LED Billboard Advertising',
  heroTitle: 'LED Billboard Advertising in Hong Kong',
  heroSubtitle: "Put Your Brand on Hong Kong's Skyline",
  heroImage: ref('led-hangseng', 'LED billboard advertising screen on the Hang Seng building in Tsim Sha Tsui, Hong Kong'),
  description: 'Seven LED billboards in Central, Wan Chai, Causeway Bay, Tsim Sha Tsui and Mong Kok.',
  fullDescription: "Looking for LED billboard advertising in Hong Kong that gives your brand a big, bold moment in the city's key districts?\n\nMoving Walls gives agencies and brands access to digital out-of-home (DOOH) LED billboards in Central, Wan Chai and Causeway Bay, Tsim Sha Tsui and Mong Kok, from wide landscape walls to a tall portrait screen.\n\nPick the sites that fit your audience, buy programmatically, and get clearer visibility into delivery and performance.",
  billboardsHeading: 'LED Billboards in Hong Kong',
  highVisibilityBillboards: gallery([
    ['Emperor Group Centre', 'Wan Chai', 'Large landscape LED wall, 2496 × 1224 px', 'led-emperor', 'LED billboard on Emperor Group Centre, Wan Chai, Hong Kong'],
    ['Worldwide House', 'Central', 'LED in the central business district, 1600 × 1200 px', 'led-worldwide', 'LED billboard on Worldwide House, Central, Hong Kong'],
    ['Lyndhurst Building', 'Central', 'Square LED screen, 1008 × 1008 px', 'led-lyndhurst', 'Square LED billboard on Lyndhurst Building, Central, Hong Kong'],
    ['LFG', 'Causeway Bay, Wan Chai District', 'Runs until 1 AM, 832 × 520 px', 'led-lfg', 'LED billboard next to Causeway Bay MTR station, Hong Kong'],
    ['Hang Seng TST Building', 'Tsim Sha Tsui', 'The widest wall in the set, 3000 × 890 px', 'led-hangseng', 'Wide LED billboard on the Hang Seng building, Tsim Sha Tsui'],
  ]),
  sections: [
    embed([
      statsSection('led', P3, 'Key Figures', [['3', 'Districts: Central and Western, Wan Chai and Yau Tsim Mong'], ['15-second', 'Spots'], ['3', 'Screen shapes: landscape, square and portrait']]),
      cardsSection('led', P3, 'Why Advertise on LED Billboards in Hong Kong?', [
        ['screen', 'Big and hard to miss', 'These are large LED walls above street level, so your creative gets the whole frame to itself.'],
        ['harbour', 'Key districts on both sides of the harbour', 'Reach Central and Wan Chai on Hong Kong Island, and Tsim Sha Tsui and Mong Kok in Kowloon.'],
        ['bolt', 'Built for one clear message', 'Each spot runs for 15 seconds, which suits launches, brand moments and bold creative.'],
        ['repeat', 'Pairs well with bus', 'Use LED for the big moment and bus stop screens for daily repeat exposure in the same plan.'],
      ], '<strong>Best for:</strong> brand launches, awareness campaigns, and finance, retail, travel and lifestyle brands that want a landmark presence.'),
      tableSection('led', P3, 'LED Billboard Advertising Locations in Hong Kong', '', ['District', 'Site', 'Creative size (px)', 'Hours'], [
        ['Central', 'Worldwide House', '1600 × 1200', '8 AM to 10 PM'],
        ['Central', 'Lyndhurst Building', '1008 × 1008', '8 AM to 11 PM'],
        ['Wan Chai', 'Emperor Group Centre', '2496 × 1224', '8:30 AM to 10 PM'],
        ['Wan Chai', 'LFG', '832 × 520', '8 AM to 1 AM'],
        ['Causeway Bay', 'Russell Street Giant LED', '896 × 1724 portrait', '9 AM to 10 PM'],
        ['Tsim Sha Tsui', 'Hang Seng TST Building', '3000 × 890', '8 AM to 11 PM'],
        ['Mong Kok', 'Mongkok New Town Mall', '2160 × 1208', '8 AM to 11 PM'],
      ], 'All spots run for 15 seconds.', 'Get a Hong Kong Media Plan'),
      listsSection('led', P3, [
        ['Billboard Sites in Detail', '', [
          'Worldwide House and Lyndhurst Building, Central: two LED sites in the central business district, one wide and one square.',
          'Emperor Group Centre and LFG, Wan Chai: a large landscape wall, plus a smaller screen that runs until 1 AM.',
          'Russell Street Giant LED, Causeway Bay: the tall portrait screen, built for vertical creative in a shopping-led district.',
          'Hang Seng TST Building, Tsim Sha Tsui: the widest wall in the set, made for bold full-frame creative.',
          'Mongkok New Town Mall, Mong Kok: a large landscape screen at a Mong Kok mall.',
        ]],
        ['Types of LED Billboards', '', ['Wide landscape LED walls', 'Square LED screens', 'Tall portrait LED screens']],
      ]),
      stepsSection('led', P3, 'From Planning to Measurement', STEPS('Compare sites by district, shape and hours.', 'Choose the sites that fit your audience, dates and budget.', 'Keep every billboard organised in one plan.', 'Get clearer visibility into delivery and performance.')),
      listsSection('ledw', P3, [
        ['Why Choose Moving Walls?', 'Choosing between billboard sites means comparing sizes, hours and districts one by one. Moving Walls puts them side by side, so you can compare and book in one place. With Moving Walls, you can:', [
          'Compare LED billboards across Central, Wan Chai, Causeway Bay, Tsim Sha Tsui and Mong Kok', 'Match the screen shape to your creative', 'Buy programmatically and adjust during the campaign', 'Pair LED with bus, MTR and rail in one plan', 'Get clearer visibility into delivery and performance',
        ]],
        ['Explore More Advertising in Hong Kong', 'Add daily frequency to your big moment.', [
          link(URLS.hk, 'Hong Kong DOOH overview'), link(URLS.mtr, 'MTR advertising in Hong Kong'), link(URLS.bus, 'Bus advertising in Hong Kong'), link(URLS.hsr, 'High-speed rail advertising in Hong Kong'),
        ]],
      ], '#FFFFFF'),
      scienceSection('led', P3, 'MW Science uses audience, location and consumer data to show how OOH shapes brand perception and behaviour.'),
    ]),
    { ...logos, _key: key() },
    banner('Plan Your LED Billboard Campaign in Hong Kong', "Tell us your audience, dates and budget. We'll come back with a plan across the billboards, bus and MTR, and the reporting to show what it delivered."),
  ],
  faqs: faq([
    ['Where can I book LED billboard advertising in Hong Kong?', 'In Central (Worldwide House, Lyndhurst Building), Wan Chai (Emperor Group Centre, LFG), Causeway Bay (Russell Street), Tsim Sha Tsui (Hang Seng TST Building) and Mong Kok (Mongkok New Town Mall).'],
    ['Can I advertise on an LED billboard in Causeway Bay?', 'Yes. The Russell Street Giant LED is a tall portrait screen in Causeway Bay, built for vertical creative.'],
    ['What creative sizes do I need?', 'Each site has its own size, from 832 × 520 px to 3000 × 890 px. The table on this page lists every size, and our team can confirm specs before you book.'],
    ['What hours do the billboards run?', 'Most run from 8 AM to 10 or 11 PM. LFG runs until 1 AM, and Russell Street runs from 9 AM to 10 PM.'],
    ['Can I buy LED billboard advertising programmatically?', 'Yes. The billboards are available through programmatic deals, so you can compare sites and adjust during the campaign.'],
    ['Can I combine LED billboards with bus, MTR or rail?', 'Yes. You can plan LED together with bus, MTR and high-speed rail placements in one campaign and manage them in one workflow.'],
    ['How much does it cost?', 'Pricing depends on the site, format and campaign length. Tell us your audience and dates, and our team will come back with a plan and rates.'],
  ]),
  seo: seo('LED Billboard Advertising in Hong Kong | DOOH Billboards', 'Put your brand on 7 LED billboards in Central, Wan Chai, Causeway Bay, Tsim Sha Tsui and Mong Kok, from wide landscape walls to a portrait screen.', 'led-hangseng'),
})

// Hong Kong country page: label the new cards as formats, not cities
const { _rev, _createdAt, _updatedAt, ...hkRest } = hk
const hkDraft = { ...hkRest, _id: `drafts.${HK}`, citiesHeading: 'Explore Advertising Formats in Hong Kong', citiesSubheading: 'Bus stop screens, LED billboards and high-speed rail station media, planned in one place.', relatedPagesHeading: 'Explore Other Advertising Formats in Hong Kong' }

const docs = [hsr, bus, led]
for (const d of docs) {
  const pub = d._id.replace('drafts.', '')
  if (await c.fetch('count(*[slug.current==$s && _type==$t && country._ref==$hk && !(_id in [$id, $d])])', { s: d.slug.current, t: d._type, hk: HK, id: pub, d: d._id })) throw new Error('Slug in use: ' + d.slug.current)
}
const tx = c.transaction()
for (const d of [...docs, hkDraft]) tx.createOrReplace(d)
await tx.commit()
console.log('Drafts created: 3 Hong Kong format pages + Hong Kong country page heading')
