// Screenshots of the per-screen adjuster on the approved demo proposal.
//   node adjust-shots.mjs <base> <outDir> <png> [width]
import puppeteer from 'puppeteer-core'
import fs from 'fs'; import path from 'path'
const [base, out, png, width = '1440'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: Number(width), height: 900 })
const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
const sleep = s => new Promise(r => setTimeout(r, s * 1000))
const shot = async n => { const f = path.join(out, `${n}-${width}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 72 }); console.log('saved', f) }
const click = async (text, scope = 'body') => { const ok = await p.evaluate((t, sc) => { const el = [...document.querySelectorAll(`${sc} button, ${sc} label`)].find(e => e.textContent.trim().startsWith(t) && e.getBoundingClientRect().width > 0); if (!el) return false; el.scrollIntoView({ block: 'center' }); el.click(); return true }, text, scope); if (!ok) console.log('MISSING', text); return ok }
await p.goto(`${base}/proposals/demo?approved=1`, { waitUntil: 'networkidle2', timeout: 180000 })
await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' })
for (let i = 0; i < 30; i++) { if (await p.evaluate(() => [...document.querySelectorAll('button')].some(x => x.textContent.includes('Adjust this screen')))) break; await sleep(1) }
await p.evaluate(() => [...document.querySelectorAll('h2')].find(h => h.textContent.includes('across the plan'))?.scrollIntoView({ block: 'start' })); await sleep(4)
await shot('1-grid')
// open screen 1, until the dialog is there (hydration)
for (let i = 0; i < 20; i++) { await click('Adjust this screen'); await sleep(.8); if (await p.$('[role=dialog][aria-labelledby=adjust-title]')) break }
await sleep(3); await shot('2-dialog')
await click('Fit the ad to the screen', '[role=dialog]'); await sleep(2.5)
// drag the top-right corner a little
const c = await p.evaluate(() => { const el = document.querySelectorAll('[role=dialog] circle[fill="#ffee00"]')[1]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
if (c) { await p.mouse.move(c.x, c.y); await p.mouse.down(); for (let i = 1; i <= 15; i++) { await p.mouse.move(c.x + i * 1.5, c.y + i); await sleep(.03) } await p.mouse.up(); await sleep(1.5) } else console.log('MISSING corner')
await p.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].find(l => l.textContent.trim().startsWith('curved screen'))?.querySelector('input')?.click()); await sleep(1.5)
await shot('3-points')
await click('Looks right', '[role=dialog]'); await sleep(1)
await click('Just for this screen', '[role=dialog]'); await sleep(.6)
const input = await p.$('[role=dialog] input[type=file]'); if (input) await input.uploadFile(png); else console.log('MISSING file input')
await sleep(4); await shot('4-own-file')
await click('Save this screen', '[role=dialog]'); await sleep(2.5); await shot('5-saved')
await click('Next', '[role=dialog]'); await sleep(4); await shot('6-next-screen')
await p.evaluate(() => document.querySelector('[role=dialog] button[aria-label=Close]')?.click()); await sleep(3)
await p.evaluate(() => [...document.querySelectorAll('h2')].find(h => h.textContent.includes('across the plan'))?.scrollIntoView({ block: 'start' })); await sleep(3)
await shot('7-grid-after')
console.log(errs.length ? errs.join('\n') : 'no page errors')
await b.close()
