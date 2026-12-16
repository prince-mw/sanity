// Packs the inventory files the server reads at run time into .inventory-server/ as gzip
// (src/lib/inventory/snapshot.ts reads them there when .inventory/ is not deployed).
// Amplify caps an SSR bundle at 220 MiB; the raw country files passed it once Vietnam was
// added (16 Dec 2026), and gzip makes them about 12 times smaller. Run after the pull and
// before `next build` (amplify.yml). No .inventory/index.json, nothing to pack.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const src = path.join(process.cwd(), '.inventory')
const out = path.join(process.cwd(), '.inventory-server')
fs.rmSync(out, { recursive: true, force: true })

const indexFile = path.join(src, 'index.json')
if (!fs.existsSync(indexFile)) {
  console.log('Inventory pack: no snapshot, nothing to pack')
  process.exit(0)
}
fs.mkdirSync(out, { recursive: true })

const slugs = Object.keys(JSON.parse(fs.readFileSync(indexFile, 'utf8')).countries ?? {})
const files = ['index.json', ...slugs.flatMap(s => [`${s}.json`, `names-en-${s}.json`])]
let before = 0, after = 0
for (const f of files) {
  const from = path.join(src, f)
  if (!fs.existsSync(from)) continue
  const raw = fs.readFileSync(from)
  try { JSON.parse(raw.toString('utf8')) } catch {
    console.log(`Inventory pack: ${f} is not valid JSON, left out`) // the pages read it as missing, same as before
    continue
  }
  const gz = zlib.gzipSync(raw, { level: 9 })
  fs.writeFileSync(path.join(out, `${f}.gz`), gz)
  before += raw.length
  after += gz.length
}
console.log(`Inventory pack: ${slugs.length} countries, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`)
