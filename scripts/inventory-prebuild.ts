// Works out each country's public sites during the build and saves them, gzipped, in
// .inventory-server/sites-<country>.json.gz (src/lib/inventory/snapshot.ts prebuiltSites).
// A fresh server then reads that small list instead of parsing the raw snapshot on a visitor's
// request: Vietnam's 53,000 records took 18 s on staging and sometimes ended in an error page
// (17 Dec 2026). Same code as the website, so the lists are the same.
//
//   npx -y tsx@4 --tsconfig tsconfig.json scripts/inventory-prebuild.ts
//
// Run after scripts/inventory-pack.mjs and before `next build` (amplify.yml). Never fails the
// build: without these files the pages work as before, only slower on a fresh server.

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import Module from 'node:module'

// The website's modules say 'server-only'; here they run outside Next, so that import is empty.
const M = Module as unknown as { _load: (req: string, ...rest: unknown[]) => unknown }
const load = M._load
M._load = function (req: string, ...rest: unknown[]) { return req === 'server-only' ? {} : load.call(this, req, ...rest) }

// The build writes its settings to .env.production (amplify.yml); the Sanity token there reads staff corrections.
for (const f of ['.env.production', '.env.local']) {
  try { process.loadEnvFile(f) } catch { /* not there */ }
}

async function main() {
  const out = path.join(process.cwd(), '.inventory-server')
  if (!fs.existsSync(out)) { console.log('Inventory prebuild: no packed inventory, nothing to do'); return }
  const { snapshotIndex } = await import('../src/lib/inventory/snapshot')
  const { sitesFor, prebuiltKey, sitePrices } = await import('../src/lib/inventory/source')
  const { listCorrections } = await import('../src/lib/inventory/corrections')
  for (const slug of Object.keys(snapshotIndex()?.countries ?? {})) {
    try {
      const t = Date.now()
      // An earlier run's list would be read back as the answer, hiding a changed rule.
      fs.rmSync(path.join(out, `sites-${slug}.json.gz`), { force: true })
      const corrections = await listCorrections(slug)
      const sites = await sitesFor(slug)
      const body = { key: prebuiltKey(slug, corrections), sites, ...sitePrices(slug) }
      fs.writeFileSync(path.join(out, `sites-${slug}.json.gz`), zlib.gzipSync(JSON.stringify(body), { level: 9 }))
      console.log(`Inventory prebuild: ${slug} ${sites.length} sites, ${corrections.length} corrections, ${Date.now() - t} ms`)
    } catch (e) {
      console.log(`Inventory prebuild: ${slug} skipped (${(e as Error).message})`)
    }
  }
}

main().catch(e => console.log(`Inventory prebuild skipped: ${(e as Error).message}`))
