// Stock photo picker inside the proposal's creative panel (approved demo + editor).
//   node photo-shots.mjs <base> <outDir>
import puppeteer from 'puppeteer-core'
import fs from 'fs'; import path from 'path'
const [base, out] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/status of 400/.test(m.text())) errs.push(m.text().slice(0, 160)) })
const sleep = s => new Promise(r => setTimeout(r, s * 1000))
const click = (t, scope = 'body') => p.evaluate((t, sc) => { const el = [...document.querySelectorAll(`${sc} button`)].find(e => e.textContent.trim().startsWith(t) && e.getBoundingClientRect().width > 0); if (!el) return false; el.scrollIntoView({ block: 'center' }); el.click(); return true }, t, scope)
async function run(url, open, label) {
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 })
  await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' })
  for (let i = 0; i < 25; i++) { if (await open()) { await sleep(.8); if (await p.$('select[aria-label=Industry]')) break } await sleep(.8) }
  await p.select('select[aria-label=Industry]', 'Beauty'); await sleep(.4)
  await click('Find photos'); await sleep(5)
  const n = await p.evaluate(() => document.querySelectorAll('button[title] img').length)
  await p.evaluate(() => [...document.querySelectorAll('button[title]')].find(b => b.querySelector('img'))?.click()); await sleep(3.5)
  await p.evaluate(() => document.querySelector('select[aria-label=Industry]')?.scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -260)); await sleep(1)
  const f = path.join(out, `${label}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 75 }); console.log(label, 'photos shown:', n, 'saved', f)
}
await run(`${base}/proposals/demo?approved=1`, () => click('Change the creative'), 'plan-page')
await run(`${base}/proposals/demo/edit#creative`, () => p.evaluate(() => { const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Your creative'); t?.click(); return !!t }), 'editor')
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors')
await b.close()
