// Drives the mock-up's "Use my own creative" mode headless: tester grant, image
// upload (letterbox + fill), video upload (live canvas), clip recording.
//   node mockup-own.mjs <base> <sitePath> <png> <mp4> <outDir>
import puppeteer from 'puppeteer-core'
import fs from 'fs'; import path from 'path'
const [base, sitePath, png, mp4, out] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 })
const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) }); p.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
await p.goto(`${base}/api/mockup/tester?back=${encodeURIComponent(sitePath)}`, { waitUntil: 'networkidle2', timeout: 180000 })
const shot = async (name) => { const f = path.join(out, name); await p.screenshot({ path: f, type: 'jpeg', quality: 70 }); console.log('saved', f) }
const clickText = async (text) => { const ok = await p.evaluate(t => { const el = [...document.querySelectorAll('button, a')].find(e => e.textContent.trim().includes(t)); if (el) { el.scrollIntoView({ block: 'center' }); el.click(); return true } return false }, text); if (!ok) console.log('MISSING button', text); return ok }
await p.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('Use my own creative')), { timeout: 120000 })
await clickText('Use my own creative'); await p.waitForSelector('input[type=file][accept*="video/mp4"]', { timeout: 20000 })
const specText = await p.evaluate(() => [...document.querySelectorAll('p')].map(e => e.textContent).find(t => /Upload an image or video/.test(t)))
console.log('SPEC:', specText)
const tpl = await p.evaluate(() => [...document.querySelectorAll('button')].map(e => e.textContent.trim()).find(t => t.startsWith('Download a blank template')))
console.log('TEMPLATE BUTTON:', tpl)
const input = await p.$('input[type=file][accept*="video/mp4"]')
await input.uploadFile(png); await new Promise(r => setTimeout(r, 2500))
console.log('FIT (image):', await p.evaluate(() => [...document.querySelectorAll('p')].map(e => e.textContent).find(t => /Your file is/.test(t))))
await p.evaluate(() => document.querySelector('[aria-label^="Preview of your ad"], canvas[aria-label^="Moving preview"]')?.scrollIntoView({ block: 'center' }))
await shot('own-image-letterbox.jpg')
if (await clickText('Fill the screen')) { await new Promise(r => setTimeout(r, 1500)); await shot('own-image-fill.jpg') }
await input.uploadFile(mp4); await new Promise(r => setTimeout(r, 4000))
console.log('FIT (video):', await p.evaluate(() => [...document.querySelectorAll('p')].map(e => e.textContent).find(t => /Your file is/.test(t))))
const live = await p.evaluate(() => { const c = document.querySelector('canvas[aria-label^="Moving preview"]'); if (!c) return null; c.scrollIntoView({ block: 'center' }); const g = c.getContext('2d'); const d = g.getImageData(c.width / 2 | 0, c.height / 2 | 0, 1, 1).data; return { w: c.width, h: c.height, centre: [...d] } })
console.log('LIVE CANVAS:', JSON.stringify(live))
await shot('own-video-live.jpg')
if (await clickText('Record a 10-second clip')) {
  await new Promise(r => setTimeout(r, 9500))
  const clip = await p.evaluate(() => { const a = [...document.querySelectorAll('a')].find(e => e.textContent.includes('Download the clip')); return a ? { href: a.href.slice(0, 30), bytes: Math.round(a.href.length * 0.75), download: a.download } : null })
  console.log('CLIP:', JSON.stringify(clip))
  await shot('own-video-clip.jpg')
}
console.log(errs.length ? 'CONSOLE ERRORS:\n' + errs.join('\n') : 'no console errors')
await b.close()
