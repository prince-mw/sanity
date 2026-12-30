// Writes page-copy translations into Sanity: one `pageTranslation` doc per page + language
// (id pageTranslation-<page>-<lang>), each entry = English text shown on that page + its translation.
// Data sets (sources.json = [{ en, pages }], translations/<lang>.json = { english: translation }):
//   solutions → scripts/data/solutions-translations   (agencies, brands, media-owners, retail)
//   products  → scripts/data/product-translations     (mw-planner, mw-influence, mw-measure, mw-science, mw-studio)
//   products2 → scripts/data/product-translations-2   (mw-activate, mw-market, mw-inventory, mw-science-lab)
//   secondary → scripts/data/secondary-translations   (about, our-story, careers, partners, contact, ooh-formats, locations,
//               and the blog, case-studies, ebooks, events, webinars, press-news list pages)
// Editors can fix a translation in Studio (Products & Pages → Page Translations).
// Re-running replaces that set's docs, so Studio edits would be overwritten — update the JSON first if needed.
//
//   node scripts/seed-solutions-translations.mjs --dry   [solutions|products|products2|secondary]   check only
//   node scripts/seed-solutions-translations.mjs --write [solutions|products|products2|secondary]   create/replace the docs
import fs from 'fs'
import path from 'path'
import { createClient } from '@sanity/client'

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const client = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })
const SETS = {
  solutions: { dir: 'solutions-translations', pages: ['agencies', 'brands', 'media-owners', 'retail'] },
  products: { dir: 'product-translations', pages: ['mw-planner', 'mw-influence', 'mw-measure', 'mw-science', 'mw-studio'] },
  products2: { dir: 'product-translations-2', pages: ['mw-activate', 'mw-market', 'mw-inventory', 'mw-science-lab'] },
  secondary: { dir: 'secondary-translations', pages: ['about', 'our-story', 'careers', 'partners', 'contact', 'ooh-formats', 'locations', 'blog', 'case-studies', 'ebooks', 'events', 'webinars', 'press-news'] },
}
const set = SETS[process.argv[3] || 'solutions']
if (!set) throw new Error('unknown set: ' + process.argv[3])
const DATA = path.join('scripts', 'data', set.dir)
const PAGES = set.pages
const LANGS = ['ja', 'ko', 'zh', 'id', 'es', 'pt']
const mode = process.argv[2] || '--dry'

const sources = JSON.parse(fs.readFileSync(path.join(DATA, 'sources.json'), 'utf8'))
const docs = []
let missing = 0
for (const lang of LANGS) {
  const file = path.join(DATA, 'translations', `${lang}.json`)
  if (!fs.existsSync(file)) { console.log(`skipping ${lang}: no translations file yet`); continue }
  const tr = JSON.parse(fs.readFileSync(file, 'utf8'))
  for (const page of PAGES) {
    const entries = sources
      .filter((s) => s.pages.includes(page))
      .map((s, i) => {
        if (!tr[s.en]) missing++
        return { _key: `e${i}`, _type: 'object', source: s.en, translation: tr[s.en] || '' }
      })
    docs.push({ _id: `pageTranslation-${page}-${lang}`, _type: 'pageTranslation', page, language: lang, entries })
  }
}
console.log(`${docs.length} docs, ${docs.reduce((a, d) => a + d.entries.length, 0)} entries, ${missing} missing translations`)
if (mode === '--write') {
  if (missing) process.exit(1)
  const tx = client.transaction()
  for (const d of docs) tx.createOrReplace(d)
  await tx.commit()
  console.log('written')
}
