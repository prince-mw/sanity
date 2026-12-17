// Programmatic DOOH consolidation, steps 2 + 3 (Dg, 2026-12-08). Sanity-only.
// 2) 301 /blog/programmatic-digital-out-of-home-pdooh -> /blog/programmatic-dooh-explained (CMS redirect),
//    unpublish the old 2023 post (isPublished false, drops out of sitemap/listing), repoint links to it.
// 3) Clear jobs: Demystifying -> media owners angle; Benefits -> advertiser benefits. New titles/descs/H1.
// Backs up every touched doc. Run: node --env-file=.env.local scripts/pdooh-consolidate-dec2026.mjs [--dry]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const DRY = process.argv.includes('--dry')
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_TOKEN, useCdn: false })
const OLD = 'programmatic-digital-out-of-home-pdooh'
const NEW_URL = 'https://www.movingwalls.com/blog/programmatic-dooh-explained'
const OLD_ID = 'dsdzDBKQU3TOwM9o6kgZq0'
const RETITLE = {
  dsdzDBKQU3TOwM9o6khazP: {
    title: 'Programmatic DOOH for Media Owners: How to Get Your Screens pDOOH-Ready',
    'seo.metaTitle': 'Programmatic DOOH for Media Owners: Sell Screens via pDOOH',
    'seo.metaDescription': 'How OOH media owners can sell digital screens through programmatic DOOH: how pDOOH works, preparing inventory, SSPs and the revenue benefits.',
  },
  dsdzDBKQU3TOwM9o6kggV9: {
    title: 'What Are the Benefits of Programmatic DOOH for Advertisers?',
    'seo.metaTitle': 'Benefits of Programmatic DOOH: 5 Advantages for Advertisers',
    'seo.metaDescription': 'The key benefits of programmatic DOOH for advertisers: real-time control, precise targeting, measurable results, fewer errors and transparent buying.',
  },
}

const posts = await client.fetch(`*[_type == "blogPost" && _id != $OLD_ID && _id != "drafts." + $OLD_ID]{_id, "slug": slug.current, content}`, { OLD_ID })
const repoint = posts.filter((p) => JSON.stringify(p.content || []).includes(`/blog/${OLD}"`))
const ids = [OLD_ID, ...Object.keys(RETITLE), ...Object.keys(RETITLE).map((i) => 'drafts.' + i), 'redirectSettings', ...repoint.map((p) => p._id)]
const backup = await client.getDocuments([...new Set(ids)])
mkdirSync('scripts/backups', { recursive: true })
if (!DRY) writeFileSync(`scripts/backups/pdooh-consolidate-${Date.now()}.json`, JSON.stringify(backup.filter(Boolean), null, 1))

const tx = client.transaction()
// redirect
const rs = backup.find((d) => d?._id === 'redirectSettings')
const source = `/blog/${OLD}`
if (rs.redirects.some((r) => r.source === source)) console.log('redirect already exists')
else {
  tx.patch('redirectSettings', { setIfMissing: { redirects: [] }, insert: { after: 'redirects[-1]', items: [{ _key: randomBytes(6).toString('hex'), _type: 'redirect', source, destination: '/blog/programmatic-dooh-explained', permanent: true, isActive: true, note: 'Merged old 2023 pDOOH post into Programmatic DOOH Explained (2026-12-08)' }] } })
  console.log('redirect', source, '-> /blog/programmatic-dooh-explained (301)')
}
// unpublish old post
tx.patch(OLD_ID, { set: { isPublished: false } })
console.log('old post isPublished -> false')
// repoint links
for (const p of repoint) {
  const content = JSON.parse(JSON.stringify(p.content).replace(new RegExp(`https?://(www\\.)?movingwalls\\.com/blog/${OLD}"`, 'g'), `${NEW_URL}"`).replace(new RegExp(`"/blog/${OLD}"`, 'g'), `"${NEW_URL}"`))
  if (JSON.stringify(content).includes(`/blog/${OLD}"`)) throw new Error('unhandled link form in ' + p._id)
  tx.patch(p._id, { set: { content } })
  console.log('repointed link in', p._id, p.slug)
}
// retitles (published + drafts if any)
for (const [id, set] of Object.entries(RETITLE)) {
  for (const d of backup.filter((x) => x && (x._id === id || x._id === 'drafts.' + id))) {
    tx.patch(d._id, { set })
    console.log(`${d._id}: H1 "${d.title}" -> "${set.title}"\n   title "${d.seo?.metaTitle}" -> "${set['seo.metaTitle']}"`)
  }
}
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
