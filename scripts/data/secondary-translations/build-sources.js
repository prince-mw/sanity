// Builds sources.json ([{ en, pages }]) for the secondary pages from
//   collected/<page>.en.json  (strings the rendered page passed through tr()/deep(), via window.__trCollect)
//   + every literal tr('…') in each page's components (catches empty states and hidden branches).
// Usage (from this folder): node build-sources.js
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const FILES = {
  about: ['src/components/AboutPageClient.tsx'],
  'our-story': ['src/components/OurStoryPageClient.tsx'],
  careers: ['src/components/CareersPageClient.tsx'],
  partners: ['src/components/PartnersListClient.tsx'],
  contact: ['src/components/ContactPageClient.tsx'],
  'ooh-formats': ['src/components/OOHFormatsPageClient.tsx'],
  locations: ['src/components/LocationsPageClient.tsx'],
  blog: ['src/components/BlogListClient.tsx'],
  'case-studies': ['src/components/CaseStudiesListClient.tsx'],
  ebooks: ['src/components/EbooksPageClient.tsx'],
  events: ['src/components/EventsPageClient.tsx'],
  webinars: ['src/components/WebinarsPageClient.tsx'],
  'press-news': ['src/components/PressNewsPageClient.tsx'],
};
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const unescape = (s, q) => s.replace(new RegExp('\\\\' + q, 'g'), q).replace(/\\n/g, ' ');
const map = new Map();
// Trust-bar stat labels arrive with their Studio translations (labelTranslations); those copies are not English source text.
const NOT_ENGLISH = new Set(['Sitios OOH', 'Pontos OOH', 'Mercados', 'Clientes', 'OOH拠点', 'OOH 사이트']);
const add = (en, page) => { en = norm(en); if (!/[A-Za-z]{2,}/.test(en) || NOT_ENGLISH.has(en) || /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(en)) return; map.set(en, [...new Set([...(map.get(en) || []), page])]); };
for (const [page, files] of Object.entries(FILES)) {
  const c = path.join(__dirname, 'collected', `${page}.en.json`);
  if (fs.existsSync(c)) for (const s of JSON.parse(fs.readFileSync(c, 'utf8'))) add(s, page);
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/\btr\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g)) add(unescape(m[2], m[1]), page);
    for (const m of src.matchAll(/\btr\(\s*[^)]*?\|\|\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g)) add(unescape(m[2], m[1]), page);
  }
}
const out = [...map].map(([en, pages]) => ({ en, pages }));
fs.writeFileSync(path.join(__dirname, 'sources.json'), JSON.stringify(out, null, 1));
const perPage = {};
for (const { pages } of out) for (const p of pages) perPage[p] = (perPage[p] || 0) + 1;
console.log(out.length, 'unique strings', perPage);
