// Internal links to the QR code post (Dg, 2026-12-08). Sanity-only.
// One link per post, in body text, to /blog/a-single-code-makes-all-the-difference. Backs up first.
// Run: node --env-file=.env.local scripts/blog-link-qr-code-post-dec2026.mjs [--dry]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const DRY = process.argv.includes('--dry')
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_TOKEN, useCdn: false })
const key = () => randomBytes(6).toString('hex')
const HREF = 'https://www.movingwalls.com/blog/a-single-code-makes-all-the-difference'
// [slug, text that identifies the block, anchor]
const LINKS = [
  ['programmatic-dooh-explained', 'Add QR codes or hashtags', 'QR codes'],
  ['unlocking-the-potential-of-digital-interactive-screens-in-outdoor-advertising', 'QR codes, NFC, and app-based interaction', 'QR codes'],
  ['unipole-billboards-the-towering-giants-of-outdoor-advertising', 'QR codes or augmented reality features', 'QR codes'],
  ['ooh-101-a-guide-to-successful-ooh-campaign-measurements', 'contextual mobile content via QR codes', 'QR codes'],
  ['what-makes-digital-screen-advertising-in-malls-so-effective', 'QR codes for instant offers', 'QR codes for instant offers'],
  ['integrating-dooh-into-omnichannel-campaigns', 'mobile offers or QR codes', 'QR codes'],
  ['how-to-design-ooh-advertising-that-actually-converts', 'scannable QR code', 'scannable QR code'],
  ['guide-to-dooh-measurement-and-incrementality', 'store, QR code or another action', 'QR code'],
  ['how-are-advertisers-measuring-screen-performance', 'Custom landing pages, QR codes, and NFC tags', 'QR codes'],
  ['dooh-airport-footfall-to-digital-engagement', 'scanning QR codes', 'scanning QR codes'],
  ['wall-facade-advertising-urban-architecture-meets-marketing-innovation', 'QR codes or augmented reality elements', 'QR codes'],
  ['from-impressions-to-impact-how-moving-walls-transforms-ooh-measurement', 'Features like QR codes', 'QR codes'],
  ['how-hong-kong-agencies-strengthen-11-11-campaigns-with-dooh', 'QR codes, campaign landing pages', 'QR codes'],
  ['how-creativity-meets-data-building-high-impact-ooh-campaigns', 'start with a QR code in your billboard ad', 'start with a QR code in your billboard ad'],
  ['unlocking-ooh-advertising-success-spots-vs-impressions-why-data-matters', 'adding a QR code to your billboard', 'adding a QR code to your billboard'],
  ['benefits-of-impression-based-digital-outdoor-advertising', 'landing pages or QR codes provides', 'QR codes'],
  ['ooh-advertising-trends-in-2021-the-resurrection', 'a QR code offering a 7-day free trial', 'QR code'],
  ['ooh-advertising-for-startups-a-guide-to-emerging-formats-and-beginner-strategies', 'Adding a simple QR code', 'a simple QR code'],
  ['dooh-strategies-campaign-objectives-media-planners-guide', 'Incorporate QR codes, short URLs', 'QR codes'],
  ['optimizing-digital-signage-with-moving-audiences-exchange', 'touch screens, and QR codes can also', 'QR codes'],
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
if (!DRY) writeFileSync(`scripts/backups/blog-link-qr-code-post-${Date.now()}.json`, JSON.stringify(docs, null, 1))
const tx = client.transaction()
for (const [slug, ctx, anchor] of LINKS) {
  for (const d of docs.filter((x) => x.slug === slug)) {
    if (JSON.stringify(d.content).includes('a-single-code-makes-all-the-difference')) { console.log('SKIP (already linked)', d._id); continue }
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
