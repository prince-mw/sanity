// Removes the LMX SSP link from the DOOHMAIN news draft, then publishes the draft.
import { createClient } from '@sanity/client'
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_TOKEN, useCdn: false })
const DRAFT = 'drafts.2339aaa9-4f77-481a-b0ef-9b374241112c'
const doc = await client.getDocument(DRAFT)
if (!doc) throw new Error('draft not found')
let removed = 0
for (const b of doc.content) {
  if (b._type !== 'block') continue
  const kill = (b.markDefs || []).filter((d) => d._type === 'link' && d.href === '/mw-activate').map((d) => d._key)
  if (!kill.length) continue
  b.markDefs = b.markDefs.filter((d) => !kill.includes(d._key))
  for (const c of b.children) c.marks = (c.marks || []).filter((m) => !kill.includes(m))
  removed += kill.length
}
const { _id, _rev, _createdAt, _updatedAt, ...rest } = doc
const pubId = DRAFT.replace('drafts.', '')
await client.transaction().createOrReplace({ ...rest, _id: pubId }).delete(DRAFT).commit()
console.log('links removed:', removed, '| published:', pubId)
