// Usage: node safari.mjs <url> <outDir>
// Real Safari engine (WebKit) on an iPhone-sized screen. Every iPhone browser,
// Chrome included, renders with WebKit, so Blink checks alone miss iPhone bugs.
//   node safari.mjs <url> <outDir> [selector...]
// Scrolls through the page, screenshots each screen, and for each figure
// (svg) reports how many shapes are visible once it's on screen.
import { webkit, devices } from 'playwright'
import fs from 'fs'
import path from 'path'

const [url, out = '.audit/safari'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await webkit.launch()
const ctx = await b.newContext({ ...devices['iPhone 15 Pro Max'] })
const p = await ctx.newPage()
const errors = []
p.on('pageerror', e => errors.push(String(e.message || e)))
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()) })
// HTTP errors count only from our own site or Sanity; outside trackers often refuse test browsers.
p.on('response', r => { if (r.status() >= 400 && /movingwalls\.com|localhost|sanity\.io/.test(new URL(r.url()).host)) errors.push(`HTTP ${r.status()} ${r.url()}`) })
await p.goto(url, { waitUntil: 'networkidle', timeout: 180000 })
const H = await p.evaluate(() => document.documentElement.scrollHeight)
const vh = p.viewportSize().height
let i = 0
for (let y = 0; y < H; y += Math.round(vh * 0.8)) {
  await p.evaluate(y => window.scrollTo(0, y), y)
  await p.waitForTimeout(1200)
  await p.screenshot({ path: path.join(out, `safari__${String(i++).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 70 })
}
// Figures: count shapes that are actually painted (opacity > 0.05, non-zero box).
const figures = await p.evaluate(async () => {
  const res = []
  for (const svg of document.querySelectorAll('main svg')) {
    const r = svg.getBoundingClientRect()
    if (r.width < 150 || r.height < 120) continue
    svg.scrollIntoView({ block: 'center' })
    await new Promise(r => setTimeout(r, 1500))
    const shapes = [...svg.querySelectorAll('circle,path,rect,polygon,text')]
    const shown = shapes.filter(s => {
      let el = s, op = 1
      while (el && el !== svg.parentElement) { op *= Number(getComputedStyle(el).opacity || 1); el = el.parentElement }
      const b = s.getBoundingClientRect()
      return op > 0.05 && (b.width > 0 || b.height > 0)
    })
    res.push({ label: svg.getAttribute('aria-label') || svg.closest('figure,section')?.querySelector('h2,h3,p')?.textContent?.slice(0, 50), shapes: shapes.length, shown: shown.length })
  }
  return res
})
// Interactive maps (MapLibre canvas): each must paint tiles. A blank canvas
// screenshots to a tiny, near-uniform PNG.
const maps = []
for (const [k, el] of (await p.$$('.maplibregl-canvas')).entries()) {
  await el.scrollIntoViewIfNeeded()
  await p.waitForTimeout(5000)
  const shot = await el.screenshot({ path: path.join(out, `map__${k}.png`) })
  const box = await el.boundingBox()
  maps.push({ map: k, width: Math.round(box?.width ?? 0), height: Math.round(box?.height ?? 0), bytes: shot.length, painted: shot.length > 20000 && (box?.height ?? 0) > 150 })
}
console.log(JSON.stringify({ frames: i, figures, maps, errors: errors.slice(0, 10) }, null, 2))
await b.close()
const blank = figures.filter(f => f.shapes > 5 && f.shown / f.shapes < 0.5)
if (blank.length || maps.some(m => !m.painted) || errors.length) process.exit(1)
