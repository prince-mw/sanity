// Internal links to Programmatic DOOH Explained (Dg, 2026-12-08). Sanity-only.
// One link per post, in body text, to /blog/programmatic-dooh-explained. Backs up first.
// Run: node --env-file=.env.local scripts/blog-link-qr-code-post-dec2026.mjs [--dry]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const DRY = process.argv.includes('--dry')
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_TOKEN, useCdn: false })
const key = () => randomBytes(6).toString('hex')
const HREF = 'https://www.movingwalls.com/blog/programmatic-dooh-explained'
const TARGET = 'programmatic-dooh-explained'
// [slug, text that identifies the block, anchor]
const LINKS = [
  ['programmatic-dooh-vs-direct-buying-in-europe-which-fits', 'Programmatic DOOH uses advertising technology', 'Programmatic DOOH'],
  ['how-ooh-buyer-landscape-changed', 'budget to programmatic DOOH and CTV', 'programmatic DOOH'],
  ['add-dooh-to-digital-campaigns-europe', 'Programmatic DOOH provides greater control', 'Programmatic DOOH'],
  ['digital-ooh-advertising-in-the-uae-a-guide-to-dooh', 'growth of programmatic Digital Out-of-Home', 'programmatic Digital Out-of-Home'],
  ['integrating-dooh-into-omnichannel-campaigns', 'Programmatic DOOH (pDOOH) enables marketers', 'Programmatic DOOH'],
  ['africa-festive-season-programmatic-dooh', 'Programmatic digital out-of-home, or programmatic DOOH', 'Programmatic digital out-of-home'],
  ['saudi-arabia-digital-ooh-incremental-reach', 'The growth of programmatic DOOH is changing this', 'programmatic DOOH'],
  ['guide-to-dooh-measurement-and-incrementality', 'Direct and programmatic buying can support', 'programmatic buying'],
  ['the-metrics-that-define-dooh-roi', 'Programmatic DOOH enables brands to reach users', 'Programmatic DOOH'],
  ['dooh-airport-footfall-to-digital-engagement', 'through programmatic digital out-of-home screens', 'programmatic digital out-of-home'],
  ['an-introduction-to-supply-side-platform-ssp', 'digital OOH and programmatic advertising', 'programmatic advertising'],
  ['from-impressions-to-impact-how-moving-walls-transforms-ooh-measurement', 'flexible pricing models and programmatic buying', 'programmatic buying'],
  ['dooh-strategy-europe-what-media-buyers-need-to-get-right', 'DOOH and programmatic DOOH are not the same thing', 'programmatic DOOH'],
  ['japan-programmatic-dooh-market-growth', 'ad serving and programmatic DOOH advertising', 'programmatic DOOH advertising'],
  ['11-11-black-friday-overseas-ooh-campaigns', 'international programmatic DOOH is already', 'programmatic DOOH'],
  ['a-guide-to-choosing-the-right-content-management-system-cms-for-your-dooh-business', 'Programmatic advertising allows advertisers', 'Programmatic advertising'],
  ['ooh-sales-strategy-scalable-revenue-engine', 'as programmatic DOOH adoption continues', 'programmatic DOOH'],
  ['self-serve-advertising-making-out-of-home-ooh-media-accessible-to-local-businesses', 'enabling programmatic advertising', 'programmatic advertising'],
  ['luxury-ooh-advertising-holiday-season-strategies', 'Programmatic OOH lets brands', 'Programmatic OOH'],
  ['how-advertisers-can-make-dooh-more-measurable-china', 'associate programmatic DOOH with performance', 'programmatic DOOH'],
]
// Link `anchor` (which must sit inside the block containing ctx, possibly across spans) without touching other marks.
function link(content, ctx, anchor) {
  for (const b of content) {
    if (b._type !== 'block') continue
    const text = b.children.map((c) => c.text).join('')
    const ci = text.indexOf(ctx)
    if (ci < 0) continue
    const start = ci + ctx.indexOf(anchor), end = start + anchor.length
    const links = new Set((b.markDefs || []).filter((d) => d._type === 'link').map((d) => d._key))
    const k = key(), out = []
    let pos = 0
    for (const c of b.children) {
      const s = pos, e = pos + c.text.length; pos = e
      if (e <= start || s >= end) { out.push(c); continue }
      if (c.marks?.some((m) => links.has(m))) throw new Error('anchor overlaps an existing link')
      const a = Math.max(start, s) - s, z = Math.min(end, e) - s
      for (const [t, marks] of [[c.text.slice(0, a), c.marks || []], [c.text.slice(a, z), [...(c.marks || []), k]], [c.text.slice(z), c.marks || []]])
        if (t) out.push({ ...c, _key: key(), text: t, marks })
    }
    b.children = out
    b.markDefs = [...(b.markDefs || []), { _type: 'link', _key: k, href: HREF }]
    return text
  }
  return null
}
const slugs = LINKS.map((l) => l[0])
const docs = await client.fetch('*[_type == "blogPost" && slug.current in $slugs]{_id, title, "slug": slug.current, content}', { slugs })
const pub = docs.filter((d) => !d._id.startsWith('drafts.'))
const drafts = docs.filter((d) => d._id.startsWith('drafts.'))
if (pub.length !== slugs.length) throw new Error(`expected ${slugs.length} posts, got ${pub.length}`)
mkdirSync('scripts/backups', { recursive: true })
if (!DRY) writeFileSync(`scripts/backups/blog-link-pdooh-explained-${Date.now()}.json`, JSON.stringify(docs, null, 1))
const tx = client.transaction()
for (const [slug, ctx, anchor] of LINKS) {
  for (const d of docs.filter((x) => x.slug === slug)) {
    if (JSON.stringify(d.content).includes(''+TARGET+'"')) { console.log('SKIP (already linked)', d._id); continue }
    const content = JSON.parse(JSON.stringify(d.content))
    const hit = link(content, ctx, anchor)
    if (!hit) throw new Error(`context not found in ${d._id}: ${ctx}`)
    tx.patch(d._id, { set: { content } })
    console.log(`${d._id.startsWith('drafts.') ? 'DRAFT ' : ''}${slug}\n  [${anchor}] … ${hit.slice(0, 160)}`)
  }
}
if (drafts.length) console.log('\ndrafts also patched:', drafts.map((d) => d._id).join(', '))
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
