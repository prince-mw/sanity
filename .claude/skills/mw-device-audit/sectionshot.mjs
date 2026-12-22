// Screenshot named sections of a page after their reveal animations ran.
//   node sectionshot.mjs <url> <outDir> <width> <selector>...
import puppeteer from 'puppeteer-core'
import fs from 'fs'; import path from 'path'
const [url, out, width, ...sels] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const p = await b.newPage(); await p.setViewport({ width: Number(width), height: 900 })
await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 })
await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' })
for (const [i, sel] of sels.entries()) {
  const el = await p.$(sel); if (!el) { console.log('missing', sel); continue }
  await el.evaluate(e => e.scrollIntoView({ block: 'start' }))
  await p.evaluate(() => window.scrollBy(0, -80)); await new Promise(r => setTimeout(r, 400))
  // scroll through the section so every child reveals
  const box = await el.boundingBox()
  for (let y = 0; y < box.height; y += 600) { await p.evaluate(y => window.scrollBy(0, y), 600); await new Promise(r => setTimeout(r, 250)) }
  await el.evaluate(e => e.scrollIntoView({ block: 'start' })); await new Promise(r => setTimeout(r, 2500))
  const file = path.join(out, `s${i + 1}-${width}.jpg`)
  await el.screenshot({ path: file, type: 'jpeg', quality: 70 }); console.log('saved', file)
}
await b.close()
