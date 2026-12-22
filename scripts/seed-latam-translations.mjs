// Spanish and Portuguese versions of the 6 LATAM country pages (Dec 2026), each at its own URL:
//   /locations/<country>-es  and  /locations/<country>-pt   for mexico, brazil, peru, chile, argentina, colombia
// Each page copies its English page (same design, images, sections) with every visible text translated.
// The English pages are untouched. Same engine as scripts/seed-sea-local-pages.mjs.
//
// Data (scripts/data/latam-translations/):
//   segments/<country>.json        [{ id, kind, en }] — English texts in page order (made by --extract)
//   translations/<country>-<lang>.json  { id: localText }
//
//   node scripts/seed-latam-translations.mjs --extract   write segments/*.json from the live English pages
//   node scripts/seed-latam-translations.mjs --dry       build + check, write nothing
//   node scripts/seed-latam-translations.mjs --draft     create/replace the 12 DRAFTS (nothing live changes)
//   node scripts/seed-latam-translations.mjs --publish   publish the drafts
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { createClient } from '@sanity/client'
const require = createRequire(import.meta.url)
const { JSDOM } = require('jsdom')

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const client = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })
const DATA = path.join('scripts', 'data', 'latam-translations')
const mode = process.argv[2] || '--dry'

// Zoho AmericasContact has Spanish and Portuguese switched on (?zf_lang=es / ?zf_lang=pt).
const FORM_TRANSLATED = { es: true, pt: true }

const COUNTRIES = ['mexico', 'brazil', 'peru', 'chile', 'argentina', 'colombia']
// --only=latam limits a run to the named pages (the LATAM hub is only run this way, so the 12 country pages
// aren't re-drafted); --from-draft reads the English DRAFT instead of the published page.
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean)
const FROM_DRAFT = process.argv.includes('--from-draft')
const PAGES = (ONLY.length ? ONLY : COUNTRIES).flatMap((c) => ['es', 'pt'].map((lang) => ({ key: c, tkey: `${c}-${lang}`, lang, country: c, id: `location-${c}-${lang}`, slug: `${c}-${lang}` })))
const fileKey = (p) => p.key

// ---------- extraction (same rules as scripts/seed-japan-ja.mjs) ----------
const SKIP_KEYS = new Set(['_key', '_type', '_ref', '_id', '_rev', '_createdAt', '_updatedAt', '_system', 'slug', 'current', 'href', 'url', 'link', 'ctaLink', 'contactFormUrl', 'code', 'backgroundColor', 'alignment', 'layout', 'maxWidth', 'sectionsPosition', 'height', 'value', 'reach', 'impressions', 'status', 'style', 'listItem', 'marks', 'platform', 'icon', 'scheduledPublishAt', 'variant', 'ctaStyle', 'columns', 'imagePosition'])
const INLINE = new Set(['A', 'STRONG', 'B', 'EM', 'I', 'SPAN', 'BR', 'SMALL', 'SUP', 'SUB', 'MARK', 'U', 'ABBR', 'CODE'])
const ATTRS = ['alt', 'title', 'aria-label', 'placeholder']
const hasLetters = (s) => /[A-Za-z]{2,}/.test(s)
const isUrlish = (s) => /^(https?:|mailto:|tel:|\/|#|image-|file-)/.test(s.trim()) || /^[a-z]+$/.test(s.trim()) && s.length < 12

function ptToTagged(block) {
  const linkIdx = {}
  ;(block.markDefs || []).forEach((m, i) => { linkIdx[m._key] = i + 1 })
  return (block.children || []).map((c) => {
    let t = (c.text || '').replace(/</g, '&lt;')
    for (const m of [...(c.marks || [])].reverse()) {
      if (m === 'strong') t = `<b>${t}</b>`
      else if (m === 'em') t = `<i>${t}</i>`
      else if (linkIdx[m]) t = `<a${linkIdx[m]}>${t}</a${linkIdx[m]}>`
      else t = `<m:${m}>${t}</m:${m}>`
    }
    return t
  }).join('')
}
let keyN = 0
const newKey = () => `lat${(keyN++).toString(36)}${Math.random().toString(36).slice(2, 7)}`
function taggedToChildren(str, block) {
  const linkKey = {}
  ;(block.markDefs || []).forEach((m, i) => { linkKey[i + 1] = m._key })
  const children = []
  const stack = []
  const re = /<(\/?)(b|i|a\d+|m:[^>]+)>/g
  let last = 0
  const push = (text) => { if (text) children.push({ _key: newKey(), _type: 'span', marks: [...stack], text: text.replace(/&lt;/g, '<') }) }
  for (let m; (m = re.exec(str));) {
    push(str.slice(last, m.index))
    last = m.index + m[0].length
    const name = m[2]
    const mark = name === 'b' ? 'strong' : name === 'i' ? 'em' : name.startsWith('a') ? linkKey[Number(name.slice(1))] : name.slice(2)
    if (m[1]) stack.splice(stack.lastIndexOf(mark), 1)
    else stack.push(mark)
  }
  push(str.slice(last))
  return children
}
function htmlSegments(html) {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`)
  const out = []
  const visit = (el) => {
    if (['STYLE', 'SCRIPT', 'NOSCRIPT', 'IFRAME'].includes(el.tagName)) return
    for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && hasLetters(v)) out.push({ node: el, kind: 'attr', attr: a, en: v }) }
    const kids = [...el.childNodes]
    const textKids = kids.filter((n) => n.nodeType === 3 && n.textContent.trim())
    const elemKids = kids.filter((n) => n.nodeType === 1)
    const allInline = elemKids.every((c) => INLINE.has(c.tagName) && [...c.querySelectorAll('*')].every((x) => INLINE.has(x.tagName)))
    if (el.tagName !== 'BODY' && hasLetters(el.textContent) && allInline && (textKids.length || elemKids.length)) {
      for (const x of el.querySelectorAll('*')) for (const a of ATTRS) { const v = x.getAttribute(a); if (v && hasLetters(v)) out.push({ node: x, kind: 'attr', attr: a, en: v }) }
      out.push({ node: el, kind: 'html', en: el.innerHTML.replace(/\s+/g, ' ').trim() })
      return
    }
    for (const n of textKids) if (hasLetters(n.textContent)) out.push({ node: n, kind: 'textnode', en: n.textContent.replace(/\s+/g, ' ').trim() })
    for (const c of elemKids) visit(c)
  }
  visit(dom.window.document.body)
  return { dom, segs: out }
}
// Walks the doc in extraction order; `tr(en, kind)` returns the replacement (or the English for --extract).
function walkDoc(d, tr) {
  const walk = (o, at = '') => {
    if (Array.isArray(o)) {
      if (o.length && o.every((b) => b && b._type === 'block')) {
        for (const b of o) { const t = ptToTagged(b); if (hasLetters(t)) b.children = taggedToChildren(tr(t, 'pt', `${at} (${b.style || 'normal'})`), b) }
        return
      }
      o.forEach((v, i) => walk(v, `${at}[${i}]`))
      return
    }
    if (o && typeof o === 'object') {
      for (const k of Object.keys(o)) {
        if (k === 'code' && typeof o[k] === 'string') {
          const { dom, segs } = htmlSegments(o[k])
          for (const s of segs) {
            const tag = s.kind === 'attr' ? `@${s.attr}` : (s.node.nodeType === 1 ? s.node.tagName : s.node.parentNode?.tagName || '').toLowerCase()
            const t = tr(s.en, s.kind === 'attr' ? 'attr' : s.kind === 'html' ? 'html' : 'text', `${at}.code <${tag}>`)
            if (s.kind === 'attr') s.node.setAttribute(s.attr, t)
            else if (s.kind === 'html') s.node.innerHTML = t
            else { const raw = s.node.textContent; s.node.textContent = raw.match(/^\s*/)[0] + t + raw.match(/\s*$/)[0] }
          }
          o[k] = dom.window.document.body.innerHTML
          continue
        }
        if (SKIP_KEYS.has(k) || k.startsWith('_')) continue
        const v = o[k]
        if (typeof v === 'string') { if (hasLetters(v) && !isUrlish(v)) o[k] = tr(v, 'text', `${at}.${k}`) }
        else walk(v, `${at}.${k}`)
      }
    }
  }
  walk(d)
}

// ---------- links & forms ----------
const LINK_MAP = Object.fromEntries(['americas', 'latam', ...COUNTRIES].flatMap((c) => ['es', 'pt'].map((l) => [`${l}:/locations/${c}`, `/locations/${c}-${l}`])))
function localise(s, lang) {
  // Only pages that have a local version in the SAME language are re-pointed (an Indonesian page links to the
  // Indonesian Jakarta page, but never to a Thai page); every other link stays on the English page.
  // Americas + the 6 LATAM pages point to the same-language version; every other link stays on the English page.
  const sameLang = Object.fromEntries(Object.entries(LINK_MAP).filter(([k]) => k.startsWith(`${lang}:`)).map(([k, v]) => [k.slice(lang.length + 1), v]))
  s = s.replace(/((?:https?:\/\/(?:www\.)?movingwalls\.com)?)(\/locations\/[a-z-]+(?:\/[a-z-]+)?)(?=[/"'?#\s)<]|$)/g, (m, host, p) => (sameLang[p] ? host + sameLang[p] : m))
  if (FORM_TRANSLATED[lang]) s = s.replace(/(https?:\/\/forms\.zohopublic\.com\/movingwallsholdingpteltd\/form\/[A-Za-z]+Contact\/formperma\/[A-Za-z0-9_-]+)(?![A-Za-z0-9_?&=-])/g, `$1?zf_lang=${lang}`)
  return s
}
const deepMapStrings = (o, fn) => Array.isArray(o) ? o.map((v) => deepMapStrings(v, fn)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === '_ref' || k === '_id' ? v : deepMapStrings(v, fn)])) : typeof o === 'string' ? fn(o) : o

// ---------- English-left check (Latin-script languages need a word test, not a script test) ----------
const EN_WORDS = /\b(the|and|with|your|our|for|from|that|this|into|across|reach|advertising|campaign|campaigns|audiences?)\b/gi
const KEEP = /^(Moving Walls|MW [A-Z][a-z]+|OOH|DOOH|pDOOH|LinkedIn|Calvin Klein)/
function englishLeftovers(doc) {
  const out = []
  const check = (t, where) => {
    const s = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (KEEP.test(s)) return
    if ((s.match(EN_WORDS) || []).length >= 3) out.push(`${where}: ${s.slice(0, 80)}`)
  }
  const walk = (o, p) => {
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${p}[${i}]`))
    if (o && typeof o === 'object') for (const k of Object.keys(o)) {
      if (k === 'code') { const { segs } = htmlSegments(o[k]); segs.forEach((s) => check(s.en, `${p}.code`)) }
      else if (!SKIP_KEYS.has(k) && !k.startsWith('_') && typeof o[k] === 'string' && !isUrlish(o[k])) check(o[k], `${p}.${k}`)
      else if (k === 'text' && typeof o[k] === 'string') check(o[k], `${p}.text`)
      else if (typeof o[k] === 'object') walk(o[k], `${p}.${k}`)
    }
  }
  walk(doc, '')
  return out
}

async function fetchEnglish(p) {
  if (FROM_DRAFT && !p.city) {
    const d = await client.getDocument(`drafts.location-${p.country}`)
    if (!d) throw new Error(`English draft not found: ${p.key}`)
    return d
  }
  const q = p.city
    ? `*[_type == "locationCity" && !(_id in path("drafts.**")) && slug.current == $city && country->slug.current == $country][0]`
    : `*[_type == "location" && !(_id in path("drafts.**")) && slug.current == $country][0]`
  const d = await client.fetch(q, { country: p.country, city: p.city || '' })
  if (!d) throw new Error(`English page not found: ${p.key}`)
  return d
}

if (mode === '--extract') {
  fs.mkdirSync(path.join(DATA, 'segments'), { recursive: true })
  for (const p of PAGES.filter((x) => x.lang === 'es')) {
    const en = await fetchEnglish(p)
    const segs = []
    let n = 0
    walkDoc(structuredClone(en), (english, kind, where) => { segs.push({ id: `s${++n}`, kind, where: where.replace(/^\./, ''), en: english.replace(/\s+/g, ' ').trim() }); return english })
    fs.writeFileSync(path.join(DATA, 'segments', `${fileKey(p)}.json`), JSON.stringify(segs, null, 1))
    const words = segs.reduce((a, s) => a + (s.en.replace(/<[^>]+>/g, ' ').match(/[A-Za-z]+/g) || []).length, 0)
    console.log(`${p.key.padEnd(20)} ${String(segs.length).padStart(4)} texts, ~${words} words (${en._id})`)
  }
} else if (mode === '--publish') {
  for (const p of PAGES) {
    const draft = await client.getDocument(`drafts.${p.id}`)
    if (!draft) { console.log('no draft for', p.id, '(already published?)'); continue }
    const { _id, _rev, _createdAt, _updatedAt, ...doc } = draft
    if (doc.country?._weak) doc.country = { _type: 'reference', _ref: doc.country._ref }
    await client.transaction().createOrReplace({ ...doc, _id: p.id }).delete(`drafts.${p.id}`).commit()
    console.log('published', p.id)
  }
} else {
  const built = []
  let problems = 0
  for (const p of PAGES) {
    const en = await fetchEnglish(p)
    const segs = JSON.parse(fs.readFileSync(path.join(DATA, 'segments', `${fileKey(p)}.json`), 'utf8'))
    const tr = JSON.parse(fs.readFileSync(path.join(DATA, 'translations', `${p.tkey}.json`), 'utf8'))
    const extraFile = path.join(DATA, 'extra', `${p.tkey}.json`)
    const extra = fs.existsSync(extraFile) ? JSON.parse(fs.readFileSync(extraFile, 'utf8')) : {}
    const d = structuredClone(en)
    let i = 0
    walkDoc(d, (english) => {
      const seg = segs[i++]
      const norm = (s) => s.replace(/\s+/g, ' ').trim()
      if (!seg || norm(seg.en) !== norm(english)) throw new Error(`${p.key}: text ${i} out of step — expected "${seg?.en?.slice(0, 50)}", got "${english.slice(0, 50)}" (English page changed since --extract?)`)
      const t = tr[seg.id]
      if (!t) throw new Error(`${p.key}: no translation for ${seg.id}`)
      return t
    })
    if (i !== segs.length) throw new Error(`${p.key}: used ${i} of ${segs.length} texts`)
    if (extra.faqs?.length) d.faqs = [...(d.faqs || []), ...extra.faqs.map((f) => ({ _key: newKey(), question: f.question, answer: f.answer }))]
    const { _id, _rev, _createdAt, _updatedAt, _system, ...rest } = d
    const out = deepMapStrings(rest, (s) => localise(s, p.lang))
    out._id = p.id
    if (p.city) out.country = { _type: 'reference', _ref: p.parent, _weak: true, _strengthenOnPublish: { type: 'location' } }
    else out.slug = { _type: 'slug', current: p.slug }
    const left = englishLeftovers(out)
    console.log(`${p.id.padEnd(24)} ${String(segs.length).padStart(4)} texts | +${extra.faqs?.length || 0} FAQs | English left: ${left.length} | forms in ${p.lang}: ${FORM_TRANSLATED[p.lang] ? 'yes' : 'not yet'}`)
    left.slice(0, 6).forEach((l) => console.log('     EN:', l))
    problems += left.length
    built.push(out)
  }
  console.log(problems ? `\n${problems} problem(s) — fix before writing.` : `\nAll ${PAGES.length} pages localised.`)
  if (mode === '--draft') {
    if (problems) process.exit(1)
    const tx = client.transaction()
    for (const d of built) tx.createOrReplace({ ...d, _id: `drafts.${d._id}` })
    await tx.commit()
    console.log(`Wrote ${built.length} drafts.`)
  }
}
