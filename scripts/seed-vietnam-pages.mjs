// Creates DRAFT Vietnam pages from the "SEA Landing Page" Google Doc ("Final Vietnam" + city tabs, 18 Nov 2026):
//   /locations/vietnam (country) and /locations/vietnam/{ho-chi-minh-city, hanoi, da-nang, can-tho}.
// Same building blocks as seed-ghana-pages.mjs (South Africa section styles) plus a venue-type table and list cards.
// Per Dg (19 Nov): screen numbers as in the doc; internal notes removed; the Philippines / Singapore comparison
// dropped; media owner names kept; "All Locations" goes to /locations; VietnamContact Zoho form.
// Photos: CC0 / public-domain Wikimedia Commons images (no attribution required), listed in PHOTOS below.
// Usage: node scripts/seed-vietnam-pages.mjs <folder with the downloaded .jpg photos>
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG_DIR = process.argv[2]
if (!IMG_DIR) { console.error('Pass the photo folder'); process.exit(1) }
const FORM = 'https://forms.zohopublic.com/movingwallsholdingpteltd/form/VietnamContact/formperma/bOtkWfyqbacPfrPXMsqNdJnxq694ZIEiO4IOP7kDxhg'
const SA = 'b4dc7c56-1d98-435b-b721-bb64196ca058'
const THAILAND = 'dsdzDBKQU3TOwM9o6hB7xx'
const VIETNAM = 'location-vietnam'

// Wikimedia Commons sources (all CC0 or public domain)
const PHOTOS = {
  'hcm-skyline': ['File:Ho Chi Minh City Skyline.jpg', 'CC0, Pimnl'],
  'hcm-1324': ['File:Ho Chi Minh City - Saigon1324.jpg', 'CC0, lumoplank'],
  'hn-skyline': ['File:Hanoi skyline with Ba Vi Mountain.jpg', 'CC0, Quangnlnhe182394'],
  'dn-city': ['File:Da Nang, Vietnam.jpg', 'CC0, Quangpraha'],
  'ct-street': ['File:Mau Than Street with Quang Duc Pagoda, Can Tho City, Vietnam.jpg', 'Public domain, Mario Behling'],
  'mall-vanhanh': ['File:Van Hanh Mall interior.jpg', 'CC0, Blueconcorde'],
  'mall-vanhanh2': ['File:Van Hanh Mall (2).jpg', 'CC0, Blueconcorde'],
  'mall-aeon': ['File:Aeon-mall-celadon-tan-phu.jpg', 'CC0, Lehuuphatlhp'],
}

const sa = await c.getDocument(SA)
const saCode = sa.sections.find((s) => s._type === 'customEmbed').code
const embedBase = sa.sections.find((s) => s._type === 'customEmbed')
const th = (await c.getDocument('drafts.' + THAILAND)) || (await c.getDocument(THAILAND))
const logos = th.sections.find((s) => s._type === 'logoCarousel')

let n = 0
const key = () => `vn${(n++).toString(36)}${Math.random().toString(36).slice(2, 7)}`

// Photos -> 1920px webp -> Sanity
const uploaded = {}
for (const name of Object.keys(PHOTOS)) {
  const buf = await sharp(path.join(IMG_DIR, name + '.jpg')).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  uploaded[name] = await c.assets.upload('image', buf, { filename: `vietnam-${name}.webp`, source: { name: 'wikimedia-commons', id: PHOTOS[name][0], url: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(PHOTOS[name][0].replace(/ /g, '_')) } })
}
const ref = (name, alt) => ({ _type: 'image', asset: { _type: 'reference', _ref: uploaded[name]._id }, ...(alt ? { alt } : {}) })
const url = (name) => uploaded[name].url
const dims = (name) => uploaded[name].metadata?.dimensions || { width: 1200, height: 675 }

const styleOf = (code, cls, prefix) => {
  const i = code.indexOf(`<section class="${cls}">`)
  if (i < 0) throw new Error('No style for ' + cls)
  const s = code.slice(code.indexOf('<style>', i), code.indexOf('</style>', i) + 8)
  return s.replace(new RegExp(cls.replace(/-[a-z]+$/, '-'), 'g'), `mw-${prefix}-`)
}
const ICON = {
  mall: '<path d="M6 8V6a6 6 0 0 1 12 0v2"/><rect x="3" y="8" width="18" height="13" rx="2"/><line x1="3" y1="13" x2="21" y2="13"/>',
  pharmacy: '<rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
  food: '<path d="M7 2v20"/><path d="M4 2v6a3 3 0 0 0 6 0V2"/><path d="M17 2c-1.7 1.3-3 3.5-3 7v3h4v10"/>',
  karaoke: '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
  gym: '<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3 9v6"/><path d="M21 9v6"/><line x1="6.5" y1="12" x2="17.5" y2="12"/>',
  hotel: '<path d="M3 20V8"/><path d="M21 20v-6a3 3 0 0 0-3-3H9v6"/><line x1="3" y1="17" x2="21" y2="17"/><circle cx="6" cy="12" r="1.6"/>',
  digital: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/><circle cx="12" cy="10" r="2"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
  science: '<path d="M9 2h6"/><path d="M10 2v6L4.5 18.5A2.3 2.3 0 0 0 6.6 22h10.8a2.3 2.3 0 0 0 2.1-3.5L14 8V2"/><line x1="7" y1="15" x2="17" y2="15"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  chart: '<line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="11" width="3" height="7"/><rect x="11" y="7" width="3" height="11"/><rect x="16" y="13" width="3" height="5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"/>',
}
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
const esc = (s) => s.replace(/&(?![a-z]+;)/g, '&amp;')
const head = (page, title) => `<!--\n  Moving Walls — ${page} Location Page: "${title}"\n-->`

const mediaSection = (p, page, title, cards, intro = '') => `${head(page, title)}
<section class="mw-${p}-media">
  ${styleOf(saCode, 'mw-za-media', p).replace('</style>', `  .mw-${p}-media__lead{ font-size:16.5px; line-height:1.7; color:var(--muted) !important; margin:14px 0 0; }\n  </style>`)}
  <div class="mw-${p}-media__container">
    <div class="mw-${p}-media__intro">
      <h2 class="mw-${p}-media__title">${esc(title)}</h2>${intro ? `\n      <p class="mw-${p}-media__lead">${esc(intro)}</p>` : ''}
    </div>
    <div class="mw-${p}-media__grid">${cards.map(([icon, h, t]) => `
      <div class="mw-${p}-media__card">
        <span class="mw-${p}-media__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[icon]}</svg></span>
        <h3>${esc(h)}</h3>
        <p>${esc(t)}</p>
      </div>`).join('')}
    </div>
  </div>
</section>`

// Text + photo + popup CTA (South Africa "Billboard Advertising" block)
const textImageSection = (p, sec, page, title, paras, cta, img, alt, imageLeft = false) => {
  const css = styleOf(saCode, 'mw-za-billboard', p).replace(/mw-[a-z]+-billboard/g, `mw-${p}-${sec}`)
  const flip = imageLeft ? `\n    @media (min-width:861px){ .mw-${p}-${sec}__media{ order:1; } .mw-${p}-${sec}__text{ order:2; } }\n  </style>` : '</style>'
  const { width, height } = dims(img)
  return `${head(page, title)}
<section class="mw-${p}-${sec}">
  ${css.replace('</style>', flip).replace('aspect-ratio:1005/561', `aspect-ratio:${width}/${height}`)}
  <div class="mw-${p}-${sec}__container">
    <div class="mw-${p}-${sec}__row">
      <div class="mw-${p}-${sec}__text">
        <h2 class="mw-${p}-${sec}__title">${esc(title)}</h2>
        ${paras.map((t) => `<p>${t}</p>`).join('\n        ')}
        <a class="mw-${p}-${sec}__btn" href="${FORM}" target="_blank" rel="noopener" data-modal-open="mw-${p}-${sec}-modal">
          ${esc(cta)}
          ${ARROW}
        </a>
      </div>
      <div class="mw-${p}-${sec}__media">
        <img src="${url(img)}?w=1200&fm=webp" alt="${esc(alt)}" width="${width}" height="${height}" loading="lazy">
      </div>
    </div>
    <!-- Contact popup: Zoho Vietnam form -->
    <div id="mw-${p}-${sec}-modal" class="mw-${p}-${sec}__modal-overlay" data-modal-root>
      <div class="mw-${p}-${sec}__modal-box" role="dialog" aria-modal="true" aria-label="Contact Moving Walls">
        <button type="button" class="mw-${p}-${sec}__modal-close" aria-label="Close" data-modal-close>&times;</button>
        <iframe id="mw-${p}-${sec}-modal-frame" class="mw-${p}-${sec}__modal-frame" title="Moving Walls Vietnam Contact Form" loading="lazy"></iframe>
      </div>
    </div>
  </div>
</section>`
}

const proseSection = (p, page, title, paras) => `${head(page, title)}
<section class="mw-${p}-market">
  ${styleOf(saCode, 'mw-za-market', p)}
  <div class="mw-${p}-market__container">
    <div class="mw-${p}-market__inner">
      <h2 class="mw-${p}-market__title">${esc(title)}</h2>
      ${paras.map((t) => `<p>${t}</p>`).join('\n      ')}
    </div>
  </div>
</section>`

// Venue-type table (or a small figures table); same palette as the South Africa sections
const tableSection = (p, page, title, intro, header, rows, note = '') => `${head(page, title)}
<section class="mw-${p}-table">
  <style>
    .mw-${p}-table{ --ink:#101828; --muted:#5B6472; --blue:#2F5FE0; --blue-tint:#EAF0FE; --line:#E2E6ED;
      background:#FFFFFF; padding:clamp(40px,6vw,72px) 16px; box-sizing:border-box; }
    .mw-${p}-table *{ box-sizing:border-box; }
    @media (min-width:640px){ .mw-${p}-table{ padding-left:24px; padding-right:24px; } }
    .mw-${p}-table__container{ max-width:960px; margin:0 auto; }
    .mw-${p}-table__title{ font-size:clamp(28px,4vw,38px); font-weight:800; line-height:1.15; color:var(--ink) !important; margin:0 0 12px; text-align:center; }
    .mw-${p}-table__intro{ font-size:16.5px; line-height:1.7; color:var(--muted) !important; margin:0 auto 28px; text-align:center; max-width:760px; }
    .mw-${p}-table__wrap{ border:1px solid var(--line); border-radius:16px; overflow-x:auto; box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-table table{ width:100%; border-collapse:collapse; min-width:420px; }
    .mw-${p}-table th{ background:var(--blue-tint); color:var(--ink) !important; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; text-align:right; padding:14px 18px; }
    .mw-${p}-table th:first-child, .mw-${p}-table td:first-child{ text-align:left; }
    .mw-${p}-table td{ font-size:15.5px; color:var(--muted) !important; text-align:right; padding:14px 18px; border-top:1px solid var(--line); font-variant-numeric:tabular-nums; }
    .mw-${p}-table td:first-child{ color:var(--ink) !important; font-weight:600; }
    .mw-${p}-table__note{ font-size:14px; line-height:1.6; color:var(--muted) !important; margin:16px 0 0; text-align:center; }
    @media (max-width:600px){ .mw-${p}-table th, .mw-${p}-table td{ padding:12px 12px; font-size:14px; } }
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
    </div>${note ? `\n    <p class="mw-${p}-table__note">${esc(note)}</p>` : ''}
  </div>
</section>`

// Two cards of tick lists (formats + why choose Moving Walls)
const listsSection = (p, page, blocks) => `${head(page, blocks.map((b) => b[0]).join(' / '))}
<section class="mw-${p}-lists">
  <style>
    .mw-${p}-lists{ --ink:#101828; --muted:#5B6472; --blue:#2F5FE0; --blue-tint:#EAF0FE; --line:#E2E6ED;
      background:#F6F8FC; padding:clamp(40px,6vw,72px) 16px; box-sizing:border-box; }
    .mw-${p}-lists *{ box-sizing:border-box; }
    @media (min-width:640px){ .mw-${p}-lists{ padding-left:24px; padding-right:24px; } }
    @media (min-width:1024px){ .mw-${p}-lists{ padding-left:32px; padding-right:32px; } }
    .mw-${p}-lists__grid{ max-width:1280px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:22px; }
    .mw-${p}-lists__card{ background:#FFFFFF; border:1px solid var(--line); border-radius:16px; padding:clamp(24px,3vw,36px); box-shadow:0 4px 20px rgba(16,24,40,.06); }
    .mw-${p}-lists__card h2{ font-size:clamp(22px,2.6vw,28px); font-weight:800; line-height:1.2; color:var(--ink) !important; margin:0 0 8px; }
    .mw-${p}-lists__lead{ font-size:15.5px; color:var(--muted) !important; margin:0 0 14px; }
    .mw-${p}-lists__card ul{ list-style:none; margin:0; padding:0; }
    .mw-${p}-lists__card li{ display:flex; gap:12px; align-items:flex-start; font-size:15.5px; line-height:1.55; color:var(--muted) !important; padding:9px 0; border-top:1px solid var(--line); }
    .mw-${p}-lists__card li:first-child{ border-top:0; }
    .mw-${p}-lists__tick{ flex:0 0 24px; width:24px !important; height:24px !important; border-radius:50%; background:var(--blue-tint); color:var(--blue); display:flex; align-items:center; justify-content:center; margin-top:1px; }
    .mw-${p}-lists__tick svg{ width:13px !important; height:13px !important; }
  </style>
  <div class="mw-${p}-lists__grid">${blocks.map(([title, lead, items]) => `
    <div class="mw-${p}-lists__card">
      <h2>${esc(title)}</h2>${lead ? `\n      <p class="mw-${p}-lists__lead">${esc(lead)}</p>` : ''}
      <ul>${items.map((t) => `\n        <li><span class="mw-${p}-lists__tick" aria-hidden="true">${TICK}</span><span>${esc(t)}</span></li>`).join('')}
      </ul>
    </div>`).join('')}
  </div>
</section>`

const embed = (parts) => ({ ...embedBase, _key: key(), code: parts.join('\n\n') })
const faq = (list) => list.map(([question, answer]) => ({ _key: key(), question, answer }))
const banner = (heading, subheading, ctaText) => ({ _key: key(), _type: 'ctaBanner', backgroundColor: 'blue', heading, subheading, ctaText, ctaLink: FORM })
const seo = (metaTitle, metaDescription, img) => {
  const t = px(metaTitle, 20), d = px(metaDescription, 14)
  if (t > 600 || d > 960) throw new Error(`SEO too wide (${t}px / ${d}px): ${metaTitle}`)
  console.log(`  title ${t}px, desc ${d}px: ${metaTitle}`)
  return { _type: 'seo', metaTitle, metaDescription, enableKeywords: false, noIndex: false, ogImage: ref(img) }
}
const CS = {
  CK: '4WosXPXvlMgq3tPqrVefrt', MAGGI: 'NUzgRk9h7jKjntS8q00aOb',
  AUTO: 'case-study-anon-automotive-brand-nationwide-dooh-vietnam',
  BEVERAGE: 'case-study-anon-global-beverage-leader-dooh-14-cities-vietnam',
  MOTOR_OIL: 'case-study-anon-global-motor-oil-brand-dooh-ho-chi-minh-city',
  SNACK_2: 'case-study-anon-global-snack-brand-retail-dooh-vietnam',
  CLEANER: 'case-study-anon-household-cleaner-brand-in-store-dooh-vietnam',
  SNACK_3: 'case-study-anon-leading-snack-brand-premium-dooh-three-cities-vietnam',
}
const proof = (ids) => ({
  _key: key(), _type: 'successStories', backgroundColor: 'gray', sectionHeading: 'See the Proof', cardStyle: 'image',
  stories: ids.map((k) => ({ _key: key(), _type: 'successStoryItem', contentType: 'caseStudy', caseStudyRef: { _type: 'reference', _ref: CS[k] } })),
})
const VENUE_HEAD = ['Venue type', 'Venues', 'Screens', 'Impressions']

// ---------- Vietnam (country) ----------
console.log('Vietnam')
const vietnam = {
  _id: `drafts.${VIETNAM}`,
  _type: 'location',
  country: 'Vietnam',
  slug: { _type: 'slug', current: 'vietnam' },
  city: 'Ho Chi Minh City',
  heroTitle: 'Outdoor Advertising in Vietnam',
  heroImage: ref('hcm-skyline', 'Ho Chi Minh City skyline across the Saigon River, Vietnam'),
  ctaButtonText: "Let's Connect",
  showAllLocationsButton: true,
  description: "Southeast Asia's largest Moving Walls network: 33,318 screens in 5,947 malls, pharmacies, restaurants and venues.",
  fullDescription: "Vietnam is one of Southeast Asia's fastest-growing consumer markets. Its urban audiences move between the street and the venues they spend their days in, so a campaign here works best when it covers both.\n\nMoving Walls offers the largest screen network in our Southeast Asian footprint: 33,318 screens across 5,947 venues in Ho Chi Minh City, Hanoi, Da Nang, Can Tho and 57 further provinces and cities.\n\nTell us the cities and the audience you want. We'll come back with the venues, the screens and what they're expected to deliver.",
  stats: [['Venues', '5,947'], ['Screens', '33,318'], ['Coverage', 'Nationwide'], ['Media Owners', '3']].map(([label, value]) => ({ _key: key(), label, value })),
  citiesHeading: 'Explore by City',
  citiesSubheading: 'Four cities, one for each region of the country. Coverage continues in 57 further provinces and cities, from Hai Phong to Lam Dong.',
  contactFormUrl: FORM,
  isActive: true,
  sectionsPosition: 'before-faqs',
  hideDefaultHero: false,
  sections: [
    embed([
      tableSection('vn', 'Vietnam', 'Where the Screens Are', 'The network is built around the places people spend time: malls, pharmacies, restaurants, gyms, hotels and karaoke venues.', VENUE_HEAD, [
        ['Karaoke and KTV', '151', '7,788', '366.0M'],
        ['Pharmacy and health', '1,165', '1,244', '55.2M'],
        ['Malls', '439', '610', '46.4M'],
        ['Restaurants and F&B', '800', '908', '33.1M'],
        ['Convenience and grocery', '240', '341', '16.5M'],
        ['Hotels', '65', '154', '10.7M'],
        ['Gyms and fitness', '236', '236', '10.0M'],
        ['Offices and lifts', '17', '17', '1.8M'],
      ]),
      mediaSection('vnm', 'Vietnam', 'Media Types Available in Vietnam', [
        ['mall', 'Mall screens', 'LCD and LED screens in AEON Mall, Vincom, Crescent Mall, Vivo City and Van Hanh Mall, including lift and standee placements.'],
        ['pharmacy', 'Pharmacy and health', '1,165 venues including the Guardian network, reaching shoppers at the point of purchase.'],
        ['food', 'Restaurants and F&B', 'Screens in Gogi House, Manwah and other chains, where diners sit for 45 minutes or more.'],
        ['karaoke', 'Karaoke and KTV', '7,788 screens in 151 venues, the highest-impression environment in the network.'],
        ['gym', 'Gyms, hotels and offices', 'California Fitness, the A25 hotel group and office lift lobbies.'],
      ]),
      textImageSection('vn', 'dooh', 'Vietnam', 'DOOH Advertising in Vietnam', [
        "Vietnam's screen network is the largest in our Southeast Asian footprint. What sets it apart is where those screens sit: in the venues people visit during the day and evening.",
        'That makes it a proximity network rather than a reach network. A pharmacy screen reaches a shopper at the shelf. A restaurant screen holds a diner for the length of a meal. A karaoke screen runs to an audience that is sitting still for hours, which is why 151 KTV venues deliver more impressions than every mall, pharmacy and restaurant in the network combined.',
        'With the Moving Walls platform, you can plan, buy and measure all of it programmatically, by city, venue type or chain. Send us a brief and we\'ll build the venue mix around your audience, with delivery reported screen by screen.',
      ], 'Get Started', 'mall-vanhanh', 'LED screen ribbon inside Van Hanh Mall, Ho Chi Minh City'),
      proseSection('vn', 'Vietnam', 'Market Landscape', [
        'Ho Chi Minh City holds the deepest coverage: 2,471 venues and 15,881 screens, just under half the national network. Hanoi follows with 1,226 venues and 5,251 screens, Da Nang adds 329 venues in central Vietnam, and Can Tho anchors the Mekong Delta with 103.',
        'Beyond the four main cities, the network reaches 57 further provinces and cities, including Binh Duong, Dong Nai, Hai Phong, Quang Ninh and Lam Dong. For a brand launching nationally, that spread covers the industrial south, the Mekong Delta, the central coast and the northern provinces in a single buy.',
        'Three media owners supply the network: Ureka Media Corporation, ATT Vietnam Communication and Prowtech.',
      ]),
      mediaSection('vnw', 'Vietnam', 'What We Bring', [
        ['digital', 'Programmatic DOOH', 'Vietnamese inventory bought by audience, venue type and daypart rather than by fixed site and month.'],
        ['team', 'Managed activation', 'A team that plans, books and runs the campaign, from brief to proof of delivery.'],
        ['science', 'MW Science', 'Brand lift studies and dynamic creative, so a campaign is measured on what it moved, not only where it ran.'],
      ]),
    ]),
    proof(['CK', 'BEVERAGE', 'CLEANER']),
    { ...logos, _key: key() },
    banner('Looking for DOOH Advertising in Vietnam?', "Tell us your cities, audience and budget. We'll come back with a plan and the reporting to show what it delivered.", 'Get Started'),
  ],
  faqs: faq([
    ['Where can I advertise in Vietnam?', 'Ho Chi Minh City, Hanoi, Da Nang and Can Tho have the deepest coverage, and the network reaches 57 further provinces and cities.'],
    ['What kinds of screens are these?', 'Digital screens in malls, pharmacies, restaurants, karaoke venues, gyms, hotels and offices, across cities and provinces nationwide.'],
    ['Can I buy by city?', 'Yes. Ho Chi Minh City, Hanoi, Da Nang and Can Tho each have their own page, and campaigns can run in one city, several, or nationally.'],
    ['How big is the network?', '33,318 screens across 5,947 venues, the largest in our Southeast Asian footprint.'],
    ['Can I buy by venue type?', 'Yes. Campaigns can target malls, pharmacies, restaurants, karaoke venues or any combination, in one city or nationally.'],
    ['How is campaign effectiveness measured?', 'Delivery is reported by venue and screen as the campaign runs, with brand lift available through MW Science.'],
  ]),
  seo: seo('DOOH & Outdoor Advertising in Vietnam | 33,000+ Screens', 'Reach Vietnam’s shoppers and diners on 33,318 screens in 5,947 malls, pharmacies, restaurants and karaoke venues, from Ho Chi Minh City to Hanoi.', 'hcm-skyline'),
}

// ---------- City pages ----------
const cityDoc = (slug, order, fields) => ({
  _id: `drafts.city-vietnam-${slug}`,
  _type: 'locationCity',
  // weak until Vietnam is published (Studio does the same for drafts); made strong on publish
  country: { _type: 'reference', _ref: VIETNAM, _weak: true, _strengthenOnPublish: { type: 'location' } },
  slug: { _type: 'slug', current: slug },
  order,
  isActive: true,
  showAllLocationsButton: true,
  contactFormUrl: FORM,
  sectionsPosition: 'before-faqs',
  ...fields,
})
const whyChoose = (plan, extra) => ['Why Choose Moving Walls', 'With Moving Walls, you can:', [plan, ...extra]]

console.log('Ho Chi Minh City')
const hcmc = cityDoc('ho-chi-minh-city', 1, {
  city: 'Ho Chi Minh City',
  heroTitle: 'Outdoor Advertising in Ho Chi Minh City',
  heroSubtitle: "Vietnam's Commercial Capital, Street and Venue",
  heroImage: ref('hcm-1324', 'Ho Chi Minh City skyline and Landmark 81 at night, Saigon River'),
  description: 'The south. 2,471 venues and 15,881 screens.',
  fullDescription: "Looking for advertising in Ho Chi Minh City that proves its impact?\n\nHo Chi Minh City is Vietnam's largest city and its commercial centre, with 14 million residents since the July 2025 merger with Binh Duong and Ba Ria-Vung Tau. Moving Walls offers 2,471 venues and 15,881 screens here, just under half the national network and the deepest coverage of any city in our Southeast Asian footprint.\n\nThe screens sit in the malls, pharmacies, restaurants, gyms and karaoke venues where the city spends its day and evening.",
  ctaButtonText: 'Plan Your Ho Chi Minh City Campaign',
  billboardsHeading: 'High Visibility Venues in Ho Chi Minh City',
  highVisibilityBillboards: [
    ['AEON MALL Tan Phu Celadon', 'Tan Phu, Ho Chi Minh City', 'Mall, 18 screen placements', 'mall-aeon'],
    ['Van Hanh Mall', 'District 10, Ho Chi Minh City', 'Mall, standee screens', 'mall-vanhanh2'],
  ].map(([name, location, description, img]) => ({ _key: key(), name, location, description, image: ref(img, `${name}, ${location}`) })),
  sections: [
    embed([
      mediaSection('hcm', 'Ho Chi Minh City', 'Why Advertise in Ho Chi Minh City', [
        ['chart', 'The deepest network in the country', "15,881 screens delivering 240 million impressions, nearly half of Vietnam's total."],
        ['pharmacy', 'Proximity, not just reach', '466 pharmacy and health venues and 182 convenience and grocery venues put a screen within reach of the shelf.'],
        ['karaoke', 'Where the evening is spent', "52 karaoke venues carry 3,847 screens, the city's highest-dwell environment."],
        ['mall', 'Mall coverage at scale', '242 mall venues including AEON Mall Tan Phu Celadon, Crescent Mall, Vivo City and Van Hanh Mall.'],
      ]),
      tableSection('hcm', 'Ho Chi Minh City', 'Venue Types in Ho Chi Minh City', '', VENUE_HEAD, [
        ['Karaoke and KTV', '52', '3,847', '32.5M'],
        ['Malls', '242', '351', '31.3M'],
        ['Pharmacy and health', '466', '514', '25.7M'],
        ['Restaurants and F&B', '487', '534', '21.4M'],
        ['Convenience and grocery', '182', '252', '13.7M'],
        ['Gyms and fitness', '202', '202', '8.7M'],
        ['Hotels', '23', '62', '1.5M'],
      ]),
      listsSection('hcm', 'Ho Chi Minh City', [
        ['Outdoor Advertising Formats', '', ['Mall LCD and LED screens, including lift and standee placements', 'Pharmacy and convenience store screens', 'Restaurant and F&B screens', 'Karaoke and KTV screens', 'Gym and hotel screens']],
        whyChoose('Access 15,881 screens across 2,471 venues in one plan', ['Target by venue type, chain or district', 'Buy programmatically and adjust mid-flight', 'Add Hanoi, Da Nang or the provinces to the same campaign', 'Measure delivery by venue, with brand lift available through MW Science']),
      ]),
    ]),
    proof(['MOTOR_OIL', 'SNACK_2', 'CK']),
    { ...logos, _key: key() },
    banner('Plan Your Ho Chi Minh City Campaign', "Tell us the audience and we'll build the venue mix around them.", 'Talk to our experts today'),
  ],
  faqs: faq([
    ['How much does advertising in Ho Chi Minh City cost?', "Pricing depends on the venue types, number of screens and campaign length. Share your audience and dates and we'll come back with a plan."],
    ['Can I target specific chains?', 'Yes. Campaigns can run across a single mall group, pharmacy chain or restaurant brand, or a mix.'],
    ['Can I target specific districts?', "Yes. Tell us the districts you want and we'll come back with the venues and screens available there."],
    ['Can I combine Ho Chi Minh City with Hanoi?', 'Yes. One plan can run across both cities and the provinces, reported venue by venue.'],
  ]),
  seo: seo('DOOH Advertising in Ho Chi Minh City | Mall & Venue Screens', 'Reach Ho Chi Minh City shoppers and diners on 15,881 screens in 2,471 malls, pharmacies, restaurants and karaoke venues, all in one plan.', 'hcm-1324'),
})

console.log('Hanoi')
const hanoi = cityDoc('hanoi', 2, {
  city: 'Hanoi',
  heroTitle: 'Outdoor Advertising in Hanoi',
  heroSubtitle: 'The Capital, From the Mall to the Pharmacy',
  heroImage: ref('hn-skyline', 'Hanoi skyline at sunset with Ba Vi Mountain in the distance'),
  description: 'The north. 1,226 venues and 5,251 screens.',
  fullDescription: "Looking for advertising in Hanoi that proves its impact?\n\nHanoi is Vietnam's capital and its second commercial centre, with 8.69 million residents. Moving Walls offers 1,226 venues and 5,251 screens across the city.\n\nThe mix differs from Ho Chi Minh City: Hanoi leans towards pharmacies, hotels and restaurants rather than karaoke, which makes it a daytime and dining network more than an evening one.",
  ctaButtonText: 'Plan Your Hanoi Campaign',
  sections: [
    embed([
      mediaSection('hn', 'Hanoi', 'Why Advertise in Hanoi', [
        ['chart', 'Capital coverage', '5,251 screens across 1,226 venues, delivering 78.9 million impressions.'],
        ['pharmacy', 'Pharmacy reach', '187 pharmacy and health venues, including the Guardian network at AEON Mall Ha Dong, put screens at the point of purchase.'],
        ['hotel', 'Hotels punch above their weight', "42 hotel venues carry 92 screens and 9.3 million impressions, more than the city's malls, reaching business and domestic travellers."],
        ['food', 'Dining dwell time', '137 restaurant venues including Gogi House and Manwah, where diners sit long enough to watch a full loop.'],
      ]),
      tableSection('hn', 'Hanoi', 'Venue Types in Hanoi', '', VENUE_HEAD, [
        ['Pharmacy and health', '187', '203', '9.7M'],
        ['Hotels', '42', '92', '9.3M'],
        ['Restaurants and F&B', '137', '171', '5.6M'],
        ['Malls', '70', '107', '5.4M'],
        ['Convenience and grocery', '16', '36', '1.6M'],
        ['Gyms and fitness', '25', '25', '1.1M'],
        ['Offices and lifts', '5', '5', '0.1M'],
      ]),
      mediaSection('hnv', 'Hanoi', 'High Visibility Venues in Hanoi', [
        ['mall', 'AEON Mall Ha Dong', 'Ha Dong. Standee screens and Guardian in-store screens.'],
        ['food', 'Gogi House, Vinhomes Ocean Park', 'Gia Lam. Restaurant screens.'],
        ['hotel', 'A25 Hotel group', 'Citywide. Hotel screens across multiple properties.'],
      ], 'Premium advertising locations with maximum exposure'),
      listsSection('hn', 'Hanoi', [
        ['Advertising Formats in Hanoi', '', ['Mall standee and in-store screens', 'Pharmacy and health retail screens', 'Restaurant and F&B screens', 'Hotel screens', 'Gym and office lift screens']],
        whyChoose('Access 5,251 screens across 1,226 venues in one plan', ['Target by venue type, chain or district', 'Buy programmatically and adjust mid-flight', 'Add Ho Chi Minh City, Da Nang or the provinces to the same campaign', 'Measure delivery by venue, with brand lift available through MW Science']),
      ]),
    ]),
    proof(['SNACK_2', 'SNACK_3', 'MAGGI']),
    { ...logos, _key: key() },
    banner('Plan Your Hanoi Campaign', "Tell us the audience and we'll build the venue mix around them.", 'Talk to our experts today'),
  ],
  faqs: faq([
    ['How much does advertising in Hanoi cost?', "Pricing depends on the venue types, number of screens and campaign length. Share your audience and dates and we'll come back with a plan."],
    ['How is Hanoi different from Ho Chi Minh City?', 'Ho Chi Minh City is roughly three times the size and skews towards karaoke and malls. Hanoi leans towards pharmacies, hotels and restaurants, so it works better for daytime and dining audiences.'],
    ['Can I target specific districts?', "Yes. Tell us the districts you want and we'll come back with the venues and screens available there."],
    ['Can I combine Hanoi with Ho Chi Minh City?', 'Yes. One plan can run across both cities and the provinces, reported venue by venue.'],
  ]),
  seo: seo('DOOH Advertising in Hanoi | Mall, Pharmacy & Hotel Screens', "Reach Hanoi's shoppers, diners and travellers on 5,251 screens in 1,226 pharmacies, hotels, restaurants and malls, planned and measured in one place.", 'hn-skyline'),
})

console.log('Da Nang')
const danang = cityDoc('da-nang', 3, {
  city: 'Da Nang',
  heroTitle: 'Outdoor Advertising in Da Nang',
  heroSubtitle: "Central Vietnam's Largest City",
  heroImage: ref('dn-city', 'Dragon Bridge over the Han River at sunset, Da Nang'),
  description: 'South central. 329 venues and 2,479 screens.',
  fullDescription: "Looking for advertising in Da Nang that proves its impact?\n\nDa Nang is the commercial centre of south-central Vietnam and the country's main coastal tourism gateway. Since merging with Quang Nam in July 2025 it has 3.07 million residents and is the largest centrally governed city by area. Moving Walls offers 329 venues and 2,479 screens across the city.",
  ctaButtonText: 'Plan Your Da Nang Campaign',
  sections: [
    embed([
      mediaSection('dn', 'Da Nang', 'Why Advertise in Da Nang', [
        ['pin', 'The south-central hub', '3.07 million residents, anchoring the region between Hanoi and Ho Chi Minh City, with both domestic and international visitors.'],
        ['digital', 'Screens where people stop', '2,479 screens across malls, restaurants, pharmacies and karaoke venues, delivering 32.4 million impressions.'],
        ['clock', 'Proximity and dwell time', 'Screens sit where people shop, eat and spend their evenings, not where they drive past.'],
        ['route', 'Part of a national buy', 'Da Nang runs alongside Ho Chi Minh City, Hanoi and Can Tho, reported venue by venue.'],
      ]),
      tableSection('dn', 'Da Nang', 'Coverage in Da Nang', 'Known venues include Guardian at Mega Market Da Nang, Gogi House at Vincom, and Kichi Kichi on Nguyen Van Linh, alongside karaoke venues and convenience stores across the city.', ['Da Nang', 'Figure'], [
        ['Venues', '329'], ['Indoor screens', '2,479'], ['Monthly impressions', '32.4M'],
      ]),
      listsSection('dn', 'Da Nang', [
        ['Advertising Formats in Da Nang', '', ['Mall and retail screens', 'Restaurant and F&B screens', 'Pharmacy and convenience store screens', 'Karaoke and KTV screens']],
        whyChoose("Reach the city's malls, restaurants and entertainment venues in one plan", ['Add Ho Chi Minh City, Hanoi or Can Tho to the same campaign', 'Buy programmatically and adjust mid-flight', 'Measure delivery by site and venue, with brand lift available through MW Science']),
      ]),
    ]),
    proof(['BEVERAGE', 'AUTO']), // the three-city snack study ran in Hanoi, Binh Duong and HCMC, not Da Nang
    { ...logos, _key: key() },
    banner('Plan Your Da Nang Campaign', "Tell us the audience and we'll build the mix around them.", 'Talk to our experts today'),
  ],
  faqs: faq([
    ['How much does advertising in Da Nang cost?', "Pricing depends on the sites, screens and campaign length. Share your audience and dates and we'll come back with a plan."],
    ['Can I target specific venue types?', 'Yes. Campaigns can run across malls, restaurants, pharmacies or entertainment venues, or a mix.'],
    ['Can I combine Da Nang with the other cities?', 'Yes. One plan can run across all four main cities and the provinces.'],
  ]),
  seo: seo('DOOH Advertising in Da Nang | Mall & Venue Screens', "Reach Da Nang's residents and visitors on 2,479 screens in 329 malls, restaurants, pharmacies and karaoke venues across central Vietnam's largest city.", 'dn-city'),
})

console.log('Can Tho')
const cantho = cityDoc('can-tho', 4, {
  city: 'Can Tho',
  heroTitle: 'Outdoor Advertising in Can Tho',
  heroSubtitle: 'The Heart of the Mekong Delta',
  heroImage: ref('ct-street', 'Mau Than Street and Quang Duc Pagoda in Can Tho city centre'),
  description: 'The Mekong Delta. 103 venues and 626 screens.',
  fullDescription: "Looking for advertising in Can Tho that proves its impact?\n\nCan Tho is the largest city in the Mekong Delta and the commercial centre of Vietnam's agricultural south. Since merging with Hau Giang and Soc Trang in July 2025 it has 4.2 million residents, making it the fourth most populous city in the country. Moving Walls offers 103 venues and 626 screens across the city.",
  ctaButtonText: 'Plan Your Can Tho Campaign',
  sections: [
    embed([
      mediaSection('ct', 'Can Tho', 'Why Advertise in Can Tho', [
        ['pin', "The Delta's commercial centre", '4.2 million residents in a region most national campaigns skip entirely.'],
        ['chart', 'High impressions for its size', "626 screens deliver 23.4 million impressions, more than 70% of Da Nang's total from a quarter of the screens."],
        ['karaoke', 'An evening audience', 'Karaoke venues dominate the local network, where audiences sit for hours.'],
        ['route', 'Completes the four-city plan', 'South, north, central and Delta in one buy.'],
      ]),
      tableSection('ct', 'Can Tho', 'Coverage in Can Tho', '', ['Can Tho', 'Figure'], [
        ['Venues', '103'], ['Screens', '626'], ['Monthly impressions', '23.4M'],
      ], 'The local network is weighted towards karaoke and entertainment venues, with convenience and grocery screens alongside.'),
      listsSection('ct', 'Can Tho', [
        ['Advertising Formats in Can Tho', '', ['Karaoke and KTV screens', 'Convenience and grocery screens', 'Restaurant and F&B screens', 'Digital screens in retail and entertainment venues']],
        whyChoose('Reach the Mekong Delta without a separate booking process', ["Reach the Delta's retail and entertainment venues in one plan", 'Add the other three cities to the same campaign', 'Measure delivery by site and venue, with brand lift available through MW Science']),
      ]),
    ]),
    proof(['BEVERAGE', 'AUTO']),
    { ...logos, _key: key() },
    banner('Plan Your Can Tho Campaign', "Tell us the audience and we'll build the mix around them.", 'Talk to our experts today'),
  ],
  faqs: faq([
    ['How much does advertising in Can Tho cost?', "Pricing depends on the sites, screens and campaign length. Share your audience and dates and we'll come back with a plan."],
    ['Why advertise in Can Tho?', "It is the Mekong Delta's main city and reaches an audience most national plans miss."],
    ['Can I combine Can Tho with the other cities?', 'Yes. One plan can run across all four main cities and the provinces.'],
  ]),
  seo: seo('DOOH Advertising in Can Tho | Mekong Delta Venue Screens', "Reach the Mekong Delta's largest city on 626 screens in 103 karaoke, convenience and retail venues, on their own or alongside Vietnam's other cities.", 'ct-street'),
})

const docs = [vietnam, hcmc, hanoi, danang, cantho]
for (const d of docs) {
  const pub = d._id.replace('drafts.', '')
  if (await c.fetch('count(*[slug.current==$s && _type==$t && !(_id in [$id, $d])])', { s: d.slug.current, t: d._type, id: pub, d: d._id })) throw new Error('Slug in use: ' + d.slug.current)
}
const csFound = await c.fetch('*[_id in $ids && status=="published"]._id', { ids: Object.values(CS) })
if (csFound.length !== Object.keys(CS).length) throw new Error('Missing case study')
const tx = c.transaction()
for (const d of docs) tx.createOrReplace(d)
await tx.commit()
console.log('Drafts created: Vietnam + 4 cities')
