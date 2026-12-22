// Uploads a big video in the proposal editor's "Client creative" tab and
// checks it is shrunk under the cap and shows as a moving mock-up.
//   node proposal-video.mjs <base> <mp4> <outFile>
import puppeteer from 'puppeteer-core'
const [base, mp4, out] = process.argv.slice(2)
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 })
const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
await p.goto(`${base}/proposals/demo/edit#creative`, { waitUntil: 'networkidle2', timeout: 180000 })
await p.waitForFunction(() => [...document.querySelectorAll('button')].some(x => x.textContent.includes('Finished creative')), { timeout: 120000 })
// the server HTML has the buttons before React hydrates: click until the upload field appears
let input = null
for (let i = 0; i < 40 && !input; i++) {
  await p.evaluate(() => [...document.querySelectorAll('#edit-creative button')].find(x => x.textContent.includes('Finished creative'))?.click())
  await new Promise(r => setTimeout(r, 750))
  input = await p.$('#edit-creative input[type=file][accept*="video/mp4"]')
}
if (!input) throw new Error('upload field never appeared')
const t0 = Date.now()
await input.uploadFile(mp4)
let last = ''
for (let i = 0; i < 120; i++) {
  await new Promise(r => setTimeout(r, 1000))
  const s = await p.evaluate(() => ({ btn: [...document.querySelectorAll('#edit-creative button')].map(x => x.textContent.trim()).find(t => /Shrinking|Save the creative|Reading/.test(t)), info: [...document.querySelectorAll('#edit-creative p')].map(x => x.textContent).find(t => /Shrunk for the proposal/.test(t)), err: document.querySelector('#edit-creative [role=alert]')?.textContent }))
  if (s.btn !== last) { console.log(`${Math.round((Date.now() - t0) / 1000)}s`, s.btn); last = s.btn }
  if (s.info || s.err) { console.log('INFO:', s.info); console.log('ERROR:', s.err); break }
}
await new Promise(r => setTimeout(r, 3000))
const live = await p.evaluate(() => { const c = document.querySelector('#edit-creative canvas[aria-label^="Moving preview"]'); if (!c) return null; c.scrollIntoView({ block: 'center' }); return { w: c.width, h: c.height } })
console.log('LIVE CANVAS:', JSON.stringify(live))
await p.evaluate(() => document.querySelector('#edit-creative')?.scrollIntoView({ block: 'start' }))
await new Promise(r => setTimeout(r, 1500))
await p.screenshot({ path: out, type: 'jpeg', quality: 70 }); console.log('saved', out)
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors')
await b.close()
