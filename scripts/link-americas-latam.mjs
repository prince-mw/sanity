// Americas pages (EN / ES / PT, 17 Dec 2026): in "Connecting The Americas", link Mexico, Colombia and Brazil to the new
// LATAM country pages and add Peru, Chile and Argentina (also linked). Creates DRAFTS; publish with the LATAM pages.
import fs from 'fs'
import { createClient } from '@sanity/client'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const A = (slug, text) => `<a href="/locations/${slug}" style="color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px">${text}</a>`
const PAGES = [
  ['americas',
    'Estados Unidos', // not used in EN
    'the United States</a>, Mexico, Colombia, Central America, the Caribbean, Brazil, and the rest of South America',
    `the United States</a>, ${A('mexico', 'Mexico')}, ${A('colombia', 'Colombia')}, Central America, the Caribbean, ${A('brazil', 'Brazil')}, ${A('peru', 'Peru')}, ${A('chile', 'Chile')}, ${A('argentina', 'Argentina')} and the rest of South America`],
  ['americas-es', '',
    'Estados Unidos</a>, México, Colombia, América Central, el Caribe, Brasil y el resto de América del Sur',
    `Estados Unidos</a>, ${A('mexico', 'México')}, ${A('colombia', 'Colombia')}, América Central, el Caribe, ${A('brazil', 'Brasil')}, ${A('peru', 'Perú')}, ${A('chile', 'Chile')}, ${A('argentina', 'Argentina')} y el resto de América del Sur`],
  ['americas-pt', '',
    'Estados Unidos</a>, no México, na Colômbia, na América Central, no Caribe, no Brasil e no restante da América do Sul',
    `Estados Unidos</a>, no ${A('mexico', 'México')}, na ${A('colombia', 'Colômbia')}, na América Central, no Caribe, no ${A('brazil', 'Brasil')}, no ${A('peru', 'Peru')}, no ${A('chile', 'Chile')}, na ${A('argentina', 'Argentina')} e no restante da América do Sul`],
]
const tx = c.transaction()
for (const [slug, , from, to] of PAGES) {
  const { _id } = await c.fetch('*[_type=="location" && slug.current==$s][0]{_id}', { s: slug })
  if (await c.getDocument('drafts.' + _id)) throw new Error('A draft already exists for ' + slug)
  const doc = await c.getDocument(_id)
  let hits = 0
  const sections = doc.sections.map((s) => {
    if (s._type !== 'customEmbed' || !s.code.includes(from)) return s
    hits++
    return { ...s, code: s.code.replace(from, to) }
  })
  if (hits !== 1) throw new Error(`Expected the coverage sentence once on ${slug}, found ${hits}`)
  const { _rev, _createdAt, _updatedAt, ...rest } = doc
  tx.create({ ...rest, _id: 'drafts.' + _id, sections })
}
await tx.commit()
console.log('Drafts created: americas, americas-es, americas-pt (6 LATAM countries linked)')
