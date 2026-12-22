// Full-page screenshots for a quick look at a page's structure.
//   node pageshot.mjs <base> <outDir> <width> <path>...
import puppeteer from 'puppeteer-core'
import fs from 'fs'
import path from 'path'
const [base, out, width, ...pages] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: Number(width), height: 900 })
for (const pg of pages) {
  await p.goto(base + pg, { waitUntil: 'networkidle2', timeout: 180000 })
  await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' })
  // scroll through so reveal animations fire
  const h = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 700) { await p.evaluate(y => window.scrollTo(0, y), y); await new Promise(r => setTimeout(r, 700)) }
  await p.evaluate(() => window.scrollTo(0, 0)); await new Promise(r => setTimeout(r, 800))
  const file = path.join(out, (pg.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home') + `-${width}.jpg`)
  await p.screenshot({ path: file, type: 'jpeg', quality: 60, fullPage: true })
  console.log('saved', file)
}
await b.close()
