// Does hovering a site on the map scroll the page? Sweeps the mouse over the
// map canvas until a popup opens, then compares scrollY before and after.
//   node hovertest.mjs <url>
import puppeteer from 'puppeteer-core'
const url = process.argv[2]
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 })
await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 })
const h = await p.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < h; y += 800) { await p.evaluate(y => window.scrollTo(0, y), y); await new Promise(r => setTimeout(r, 200)) }
await new Promise(r => setTimeout(r, 3000))
// Site cards (id="site-…") open the map popup on hover. Hover each of the
// first six and see whether the page moves.
const cards = await p.$$('[id^="site-"]')
console.log('maps', (await p.$$('.maplibregl-map canvas')).length, 'cards', cards.length)
let bad = 0
for (const c of [cards[0], cards[0], ...cards.slice(1, 6)]) {
  await c.evaluate(e => e.scrollIntoView({ block: 'center' })); await new Promise(r => setTimeout(r, 1500))
  const box = await c.boundingBox(); if (!box) continue
  const y0 = await p.evaluate(() => window.scrollY)
  const inView = box.y > 0 && box.y < 900
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await new Promise(r => setTimeout(r, 900))
  const popup = !!(await p.$('.maplibregl-popup'))
  const y1 = await p.evaluate(() => window.scrollY)
  const id = await c.evaluate(e => e.id)
  if (y0 !== y1) bad++
  console.log(id, 'inView', inView, 'popup', popup, 'scrollY', y0, '->', y1, y0 === y1 ? 'ok' : 'SCROLLED')
}
console.log(bad ? `FAIL: ${bad} hovers scrolled the page` : 'PASS: no hover moved the page')
await b.close()
