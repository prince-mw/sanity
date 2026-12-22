// Records a page as video for the Ava townhall film: 1920×1080, real time.
//   node record.mjs <url> <out.webm> <steps.json>
// steps.json: [action...] or { setup: [action...], steps: [action...] } — setup runs before the camera rolls.
// actions:
//   { wait: s }                                   pause
//   { scrollTo: px | 'css' | {text, tag?}, dur, offset? }   eased scroll; offset = where the target lands from the top
//   { hover: 'css' }                              move the mouse onto it
//   { click: 'css' | {text, within?, tag?, nth?} } move + click (text = starts-with match)
//   { type: 'css' | {placeholder}, text, delay? } click the field and type like a person
//   { select: 'css', value }                      choose an <option>
//   { upload: 'css', file }                       set a file input
//   { check: 'label text' }                       click the checkbox whose label starts with it
//   { drag: 'css', nth?, dx, dy, dur? }           press on an element (e.g. a corner dot) and drag it
//   { js: 'code' }                                run in the page (await allowed)
//   { goto: 'url' }                               navigate (camera keeps rolling)
// Cookie banner, chat widgets and the Next.js dev badge are hidden.
import puppeteer from 'puppeteer-core'
import fs from 'fs'
const [url, out, stepsFile] = process.argv.slice(2)
const raw = JSON.parse(fs.readFileSync(stepsFile, 'utf8'))
const { setup = [], steps = [] } = Array.isArray(raw) ? { steps: raw } : raw
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, defaultViewport: { width: 1920, height: 1080 }, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage()
const sleep = s => new Promise(r => setTimeout(r, s * 1000))
const tidy = () => p.evaluate(() => {
  for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none'
  if (!document.getElementById('rec-tidy')) { const s = document.createElement('style'); s.id = 'rec-tidy'; s.textContent = 'iframe[title*="chat" i], #zsiq_float, .zsiq_floatmain, nextjs-portal{display:none!important} html{scroll-behavior:auto!important}'; document.head.appendChild(s) }
}).catch(() => {})
async function warm() {
  await tidy()
  const h = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 900) { await p.evaluate(y => window.scrollTo(0, y), y); await sleep(.12) }
  await p.evaluate(() => window.scrollTo(0, 0)); await sleep(2.5); await tidy()
}
async function point(target) {
  return p.evaluate(c => {
    const pick = () => {
      if (typeof c === 'string') return document.querySelector(c)
      const pool = [...document.querySelectorAll(c.within ? `${c.within} ${c.tag || 'button, a, label'}` : (c.tag || 'button, a, label'))]
      const hits = pool.filter(e => e.textContent.trim().startsWith(c.text) && e.getBoundingClientRect().width > 0)
      return hits[c.nth || 0]
    }
    const el = pick(); if (!el) return null
    el.scrollIntoView({ block: 'nearest' })
    const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }, target)
}
async function run(s) {
  if (s.wait) await sleep(s.wait)
  if (s.goto) { await p.goto(s.goto, { waitUntil: 'networkidle2', timeout: 180000 }); await tidy() }
  if (s.js) await p.evaluate(`(async () => { ${s.js} })()`)
  if (s.scrollTo !== undefined) {
    await p.evaluate(async ({ to, dur, offset }) => {
      const el = typeof to === 'number' ? null : typeof to === 'string' ? document.querySelector(to) : [...document.querySelectorAll(to.tag || 'h1,h2,h3,button,a')].find(e => e.textContent.trim().startsWith(to.text))
      const target = typeof to === 'number' ? to : (el?.getBoundingClientRect().top ?? 0) + window.scrollY - (offset ?? 90)
      const y0 = window.scrollY, d = target - y0, t0 = performance.now()
      await new Promise(res => { const f = now => { const k = Math.min(1, (now - t0) / (Math.max(.01, dur) * 1000)); const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; window.scrollTo(0, y0 + d * e); k < 1 ? requestAnimationFrame(f) : res() }; requestAnimationFrame(f) })
    }, { to: s.scrollTo, dur: s.dur ?? 2, offset: s.offset })
  }
  if (s.hover) { const at = await point(s.hover); if (at) await p.mouse.move(at.x, at.y, { steps: 20 }); else console.log('MISSING hover', JSON.stringify(s.hover)) }
  if (s.click) { const at = await point(s.click); if (at) { await p.mouse.move(at.x, at.y, { steps: 18 }); await sleep(.3); await p.mouse.click(at.x, at.y) } else console.log('MISSING click', JSON.stringify(s.click)) }
  if (s.type) {
    const sel = typeof s.type === 'string' ? s.type : `[placeholder^="${s.type.placeholder}"]`
    const at = await point(sel); if (!at) { console.log('MISSING type', sel); return }
    await p.mouse.move(at.x, at.y, { steps: 12 }); await p.mouse.click(at.x, at.y); await sleep(.2)
    await p.keyboard.type(s.text, { delay: s.delay ?? 55 })
  }
  if (s.select) await p.select(s.select, String(s.value))
  if (s.upload) { const el = await p.$(s.upload); if (el) await el.uploadFile(s.file); else console.log('MISSING upload', s.upload) }
  if (s.check) { const at = await point({ text: s.check, tag: 'label' }); if (at) { await p.mouse.move(at.x - 60, at.y, { steps: 12 }); await sleep(.25); await p.evaluate(t => [...document.querySelectorAll('label')].find(l => l.textContent.trim().startsWith(t))?.querySelector('input')?.click(), s.check) } else console.log('MISSING check', s.check) }
  if (s.drag) {
    const at = await p.evaluate(({ sel, nth }) => { const el = document.querySelectorAll(sel)[nth || 0]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }, { sel: s.drag, nth: s.nth })
    if (!at) { console.log('MISSING drag', s.drag); return }
    await p.mouse.move(at.x, at.y, { steps: 15 }); await sleep(.25); await p.mouse.down()
    const n = Math.round((s.dur ?? 1) * 30)
    for (let i = 1; i <= n; i++) { await p.mouse.move(at.x + s.dx * i / n, at.y + s.dy * i / n); await sleep(1 / 30) }
    await p.mouse.up(); await sleep(.2)
  }
}
await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 })
for (const s of setup) await run(s)
await warm()
const rec = await p.screencast({ path: out })
for (const s of steps) await run(s)
await rec.stop()
await b.close()
console.log('saved', out)
