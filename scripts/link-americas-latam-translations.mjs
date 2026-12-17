// Points the LATAM country links on /locations/americas-es and /locations/americas-pt to the Spanish /
// Portuguese country pages (mexico-es, brazil-pt, …). Writes DRAFTS; pass --publish to publish them.
import fs from 'fs'
import { createClient } from '@sanity/client'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const client = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })
const PAGES = { es: '90yEAhvqNgokEgbU2TKTDN', pt: 'location-americas-pt' }
const COUNTRIES = ['mexico', 'brazil', 'peru', 'chile', 'argentina', 'colombia']
const publish = process.argv.includes('--publish')
for (const [lang, id] of Object.entries(PAGES)) {
  if (publish) {
    const d = await client.getDocument(`drafts.${id}`)
    if (!d) { console.log('no draft', id); continue }
    const { _id, _rev, _createdAt, _updatedAt, ...rest } = d
    await client.transaction().createOrReplace({ ...rest, _id: id }).delete(`drafts.${id}`).commit()
    console.log('published', id)
    continue
  }
  const doc = await client.getDocument(id)
  let n = 0
  const re = new RegExp(`(href=\\\\?")(/locations/(?:${COUNTRIES.join('|')}))(\\\\?")`, 'g')
  const json = JSON.stringify(doc).replace(re, (m, a, p, b) => { n++; return `${a}${p}-${lang}${b}` })
  const { _id, _rev, _createdAt, _updatedAt, ...rest } = JSON.parse(json)
  await client.createOrReplace({ ...rest, _id: `drafts.${id}` })
  console.log(`drafts.${id}: ${n} links → -${lang}`)
}
