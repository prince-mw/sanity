// Renders the "See your ad here" mock-up for site pages and saves the preview
// image, so the composite can be judged by eye without the browser pane.
//   node mockup-shot.mjs <base> <outDir> <tagline> <logoUrl|-> <industry|-> <pagePath>...
import puppeteer from 'puppeteer-core'
import fs from 'fs'
import path from 'path'

const [base, out, tagline, logoUrl, industry, ...pages] = process.argv.slice(2)
const brand = process.env.MOCKUP_BRAND || ''
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.setViewport({ width: 1366, height: 900 })
const errs = []
p.on('pageerror', e => errs.push(String(e.message)))
p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
for (const pg of pages) {
  await p.goto(base + pg, { waitUntil: 'networkidle2', timeout: 180000 })
  const res = await p.evaluate(async ({ tagline, logoUrl, industry, brand }) => {
    const setVal = (el, v) => { const s = Object.getOwnPropertyDescriptor(el.__proto__, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) }
    const wait = ms => new Promise(r => setTimeout(r, ms))
    await wait(1500) // let React hydrate before touching the inputs
    const tag = document.querySelector('input[placeholder*="Fresh coffee"]'); if (!tag) return { error: 'no mock-up on page' }
    setVal(tag, tagline)
    if (industry && industry !== '-') setVal(document.querySelector('select[aria-label=Industry]'), industry)
    if (brand) { const bi = document.querySelector('input[placeholder*="Jaosamut"]'); if (bi) setVal(bi, brand) }
    if (logoUrl && logoUrl !== '-') {
      const blob = await (await fetch(logoUrl)).blob(); const dt = new DataTransfer(); dt.items.add(new File([blob], 'logo.png', { type: blob.type || 'image/png' }))
      const fi = document.querySelector('input[type=file][accept*="png"]'); fi.files = dt.files; fi.dispatchEvent(new Event('change', { bubbles: true }))
    }
    await wait(800)
    if (industry && industry !== '-') {
      ;[...document.querySelectorAll('button')].find(b => b.textContent.includes('Find photos'))?.click()
      for (let i = 0; i < 20 && !document.querySelector('li button img'); i++) await wait(300)
      const before = document.querySelector('img[alt^="Preview of your ad"]')?.src
      document.querySelector('li button img')?.closest('button').click()
      for (let i = 0; i < 30; i++) { await wait(300); const now = document.querySelector('img[alt^="Preview of your ad"]')?.src; if (now && now !== before) break }
    }
    let img = null
    for (let i = 0; i < 40 && !img; i++) { await wait(300); img = document.querySelector('img[alt^="Preview of your ad"]') }
    // a composite is photo-sized (< 1000px); a flat creative is 1200px wide — wait for the composite
    for (let i = 0; i < 40; i++) { img = document.querySelector('img[alt^="Preview of your ad"]'); if (img && img.naturalWidth && img.naturalWidth < 1000) break; await wait(300) }
    await wait(800); img = document.querySelector('img[alt^="Preview of your ad"]')
    return img ? { src: img.src } : { error: 'no preview rendered: ' + (document.querySelector('[role=alert]')?.textContent || 'no error shown') }
  }, { tagline, logoUrl, industry, brand })
  const name = pg.replace(/\W+/g, '-').replace(/^-|-$/g, '')
  if (res.src) { fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(res.src.split(',')[1], 'base64')); console.log('saved', name) }
  else console.log(name, res.error, errs.slice(-3))
  errs.length = 0
}
await b.close()
