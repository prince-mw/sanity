// Checks a running site's sitemap (docs/specs/sitemap-inventory-places.md):
//
//   node scripts/sitemap-check.mjs http://localhost:3000 [--live]
//
// Every /locations address answers 200 without a redirect, is allowed in search and names itself as
// canonical; no address is listed twice. With --live, nothing movingwalls.com lists today is missing.
// Ends with an error code when anything fails.

const LIVE = 'https://www.movingwalls.com'
const base = (process.argv[2] ?? '').replace(/\/$/, '')
if (!/^https?:\/\//.test(base)) { console.error('Usage: node scripts/sitemap-check.mjs <address> [--live]'); process.exit(1) }
const PARALLEL = 6

const listOf = async site => {
  const res = await fetch(`${site}/sitemap.xml`)
  if (!res.ok) throw new Error(`${site}/sitemap.xml answered ${res.status}`)
  return [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
}

const problems = []
const started = Date.now()
const urls = await listOf(base)
console.log(`${urls.length} addresses, sitemap answered in ${Date.now() - started} ms`)
if (!urls.length) problems.push('the sitemap is empty')
if (urls.length > 50000) problems.push(`${urls.length} addresses: over Google's 50,000 a file`)
const seen = new Set()
for (const u of urls) { if (seen.has(u)) problems.push(`listed twice: ${u}`); seen.add(u) }
if (process.argv.includes('--live')) {
  const missing = (await listOf(LIVE)).filter(u => !seen.has(u))
  console.log(`${missing.length} of the live sitemap's addresses missing`)
  problems.push(...missing.map(u => `on live, not here: ${u}`))
}

const paths = [...seen].filter(u => u.startsWith(`${LIVE}/locations`)).map(u => u.slice(LIVE.length))
const byCountry = {}
for (const p of paths) {
  const [, , country, ...rest] = p.split('/')
  if (!country) continue
  const row = (byCountry[country] ??= { country: 0, city: 0, area: 0 })
  row[['country', 'city', 'area'][rest.length]]++
}
console.table(Object.fromEntries(Object.entries(byCountry).filter(([, r]) => r.area || r.city > 1).sort((a, b) => b[1].city + b[1].area - a[1].city - a[1].area)))

let ok = 0
const todo = [...paths]
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let p = todo.shift(); p; p = todo.shift()) {
    try {
      const res = await fetch(base + p, { redirect: 'manual', signal: AbortSignal.timeout(120_000) })
      const html = await res.text()
      const bad = []
      if (res.status !== 200) bad.push(`answered ${res.status}`)
      else {
        if (/noindex/i.test(res.headers.get('x-robots-tag') ?? '') || /<meta name="robots" content="[^"]*noindex/i.test(html)) bad.push('noindex')
        const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
        if (canonical && canonical !== LIVE + p) bad.push(`canonical is ${canonical}`)
      }
      if (bad.length) problems.push(`${p}: ${bad.join(', ')}`)
      else ok++
    } catch (e) { problems.push(`${p}: ${e.message}`) }
  }
}))
console.log(`${ok} of ${paths.length} location addresses fine, ${Math.round((Date.now() - started) / 1000)} s`)
if (problems.length) { console.log(`\n${problems.length} problems:\n${problems.slice(0, 100).join('\n')}`); process.exit(1) }
