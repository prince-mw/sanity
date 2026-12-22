// Device audit for movingwalls.com pages. Local only: run it against a build
// nobody else can see (the dev server, or `npm run build && npm start`),
// read the screenshots, fix, re-run. Push only when every device passes.
//
//   node audit.mjs [--parallel 4] --base http://localhost:3200 --pages /locations/malaysia[,/other] [--devices phone,tablet,desktop or device names, e.g. iphone-15,ipad-air] [--engines chrome,safari] [--out DIR]
//
// Two engines, because every iPhone browser (Chrome included) is Apple's
// WebKit: 'chrome' = Chrome on Android phones, tablets and desktops;
// 'safari' = real WebKit on iPhone SE / 15 / 15 Pro Max, iPad and a Mac.
// Writes DIR/report.json, DIR/report.md and DIR/index.html (contact sheet),
// plus one screenshot per scroll step per device. Exit code 1 when any check fails.

import puppeteer from 'puppeteer-core'
import { webkit, devices as PW } from 'playwright'
import fs from 'fs'
import path from 'path'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://localhost:3200').replace(/\/$/, '')
const PAGES = arg('pages', '/locations/malaysia').split(',').map(s => s.trim()).filter(Boolean)
const GROUPS = arg('devices', 'phone,tablet,desktop').split(',')
const ENGINES = arg('engines', 'chrome,safari').split(',')
const OUT = path.resolve(arg('out', path.join(process.cwd(), '.audit', new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'))))
const CHROME = arg('chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe')

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const DEVICES = [
  { group: 'phone', name: 'phone-360', width: 360, height: 780, touch: true, ua: ANDROID },
  { group: 'phone', name: 'phone-390', width: 390, height: 844, touch: true, ua: ANDROID },
  { group: 'phone', name: 'phone-430', width: 430, height: 932, touch: true, ua: ANDROID },
  { group: 'tablet', name: 'tablet-768', width: 768, height: 1024, touch: true, ua: IPAD },
  { group: 'tablet', name: 'tablet-1024', width: 1024, height: 1366, touch: true, ua: IPAD },
  { group: 'desktop', name: 'desktop-1366', width: 1366, height: 768, touch: false },
  { group: 'desktop', name: 'desktop-1536', width: 1536, height: 864, touch: false },
  { group: 'desktop', name: 'desktop-1920', width: 1920, height: 1080, touch: false },
  // Safari engine (WebKit). Profiles from Playwright; the SE is today's 375px model.
  { engine: 'safari', group: 'phone', name: 'iphone-se', pw: { ...PW['iPhone SE'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 } } },
  { engine: 'safari', group: 'phone', name: 'iphone-15', pw: PW['iPhone 15'] },
  { engine: 'safari', group: 'phone', name: 'iphone-15-pro-max', pw: PW['iPhone 15 Pro Max'] },
  { engine: 'safari', group: 'tablet', name: 'ipad-air', pw: { ...PW['iPad Pro 11'], viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 } } },
  { engine: 'safari', group: 'desktop', name: 'mac-safari-1440', pw: { ...PW['Desktop Safari'], viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 } } },
].map(d => d.pw ? { ...d, width: d.pw.viewport.width, height: d.pw.viewport.height, touch: !!d.pw.hasTouch } : { engine: 'chrome', ...d })
 .filter(d => (GROUPS.includes(d.group) || GROUPS.includes(d.name)) && ENGINES.includes(d.engine))
if (!DEVICES.length) { console.error('No devices match --devices/--engines. Use groups (phone,tablet,desktop) or names (e.g. iphone-15).'); process.exit(2) }

// Runs inside the page once everything has been scrolled into view.
function staticChecks(touch) {
  const W = document.documentElement.clientWidth, H = innerHeight, out = []
  const add = (check, detail, el) => out.push({ check, detail, where: el ? describe(el) : '' })
  function describe(el) {
    const sec = el.closest('section,figure,header,footer,nav')
    const h = sec?.querySelector('h1,h2,h3')?.textContent?.trim().slice(0, 40)
    return `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}"${h ? ` in "${h}"` : ''}`
  }
  // Text inside a closed <details> (an FAQ answer) is not on screen, whatever its box says (11 Nov 2026).
  const visible = el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const det = el.closest('details'); if (det && !det.open && !el.closest('summary')) return false; for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false } return true }
  const clippedByAncestor = el => { const r = el.getBoundingClientRect(); for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflow)) { const p = e.getBoundingClientRect(); if (r.right > p.right + 1 || r.left < p.left - 1) return true } } return false }

  // 1. Sideways scroll
  const over = document.documentElement.scrollWidth - W
  if (over > 1) add('sideways-scroll', `page is ${over}px wider than the screen`)

  // 2. Things outside the screen that nothing clips
  for (const el of document.querySelectorAll('main *')) {
    const r = el.getBoundingClientRect()
    if (r.width && (r.right > W + 1 || r.left < -1) && visible(el) && !clippedByAncestor(el) && !el.closest('[aria-hidden="true"]')) { add('off-screen', `${Math.round(r.left)}..${Math.round(r.right)} of ${W}px`, el); if (out.length > 200) break }
  }

  // 3. Text under 12px (SVG text measured at its rendered scale)
  const leaves = [...document.querySelectorAll('main *')].filter(e => (e.childElementCount === 0 || e.tagName === 'text') && (e.textContent || '').trim() && visible(e))
  for (const el of leaves) {
    let px = parseFloat(getComputedStyle(el).fontSize)
    const svg = el.ownerSVGElement
    if (svg && svg.viewBox.baseVal?.width) px *= svg.getBoundingClientRect().width / svg.viewBox.baseVal.width
    if (px < 11.5) add('text-too-small', `${px.toFixed(1)}px`, el)
  }

  // 4. Text overlapping text (same section/figure, real overlap only)
  const boxes = leaves.filter(e => !e.closest('[aria-hidden="true"] text') || e.tagName === 'text').map(e => ({ e, r: e.getBoundingClientRect() }))
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
    if (x > 4 && y > 4 && x * y > 0.25 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) add('text-overlap', `overlaps ${describe(b.e)}`, a.e)
  }

  // 5. Text cut off inside its box
  for (const el of document.querySelectorAll('main h1,main h2,main h3,main p,main li,main button,main a')) {
    const cs = getComputedStyle(el)
    if (visible(el) && /(hidden|clip)/.test(cs.overflow + cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis') add('text-cut-off', `${el.scrollWidth - el.clientWidth}px hidden`, el)
  }

  // 6. Tap targets (touch devices; links inside running text are exempt)
  if (touch) for (const el of document.querySelectorAll('a[href],button,input,select,textarea,[role=button]')) {
    if (!visible(el) || el.closest('p,li p') && el.tagName === 'A') continue
    if (el.classList.contains('sr-only') && el.closest('label')) continue // a visually-hidden input inside a label: the label is the tap target
    const r = el.getBoundingClientRect()
    if (r.width < 44 && r.height < 44 || Math.min(r.width, r.height) < 32) add('tap-target', `${Math.round(r.width)}x${Math.round(r.height)}px`, el)
  }

  // 7. Line length of running text
  for (const el of document.querySelectorAll('main p')) {
    if (!visible(el) || (el.textContent || '').length < 120) continue
    const fs = parseFloat(getComputedStyle(el).fontSize), cpl = el.getBoundingClientRect().width / (fs * 0.53)
    if (cpl > 95) add('line-too-long', `~${Math.round(cpl)} characters per line`, el)
  }

  // 8. Section edges (desktop): wide content blocks should share one left edge
  if (W >= 1024) {
    const lefts = new Map()
    for (const c of document.querySelectorAll('.mw-container')) { if (!visible(c) || c.closest('header,footer')) continue; const cs = getComputedStyle(c); const l = Math.round(c.getBoundingClientRect().left + parseFloat(cs.paddingLeft)); lefts.set(l, (lefts.get(l) || 0) + 1) }
    if (lefts.size > 1) add('edges-misaligned', `content starts at ${[...lefts.keys()].join(', ')}px`)
  }

  // 9. A single picture taller than the screen on a phone
  if (W < 768) for (const el of document.querySelectorAll('main svg, main img, main video')) {
    const r = el.getBoundingClientRect()
    if (visible(el) && r.height > H * 0.75 && r.width > W * 0.5) add('graphic-too-tall', `${Math.round(r.height)}px tall on a ${H}px screen`, el)
  }

  // 10-13. Inside graphics (maps, charts): judged on what is painted on screen.
  const opacityOf = el => { let o = 1; for (let e = el; e && e.tagName.toLowerCase() !== 'svg'; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || 1); return o * parseFloat(el.getAttribute('fill-opacity') ?? 1) }
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  const label = el => (el.tagName.toLowerCase() === 'text' ? el.textContent.trim().slice(0, 25) : 'pin')
  for (const svg of document.querySelectorAll('main svg')) {
    const sr = svg.getBoundingClientRect()
    if (sr.width < 150 || sr.height < 100 || !visible(svg)) continue
    const scale = svg.viewBox.baseVal?.width ? sr.width / svg.viewBox.baseVal.width : 1

    // 10. graphic-blank: most shapes never painted (the iPhone bug of 4 Nov 2026)
    const shapes = [...svg.querySelectorAll('circle,path,rect,polygon,text,line')].filter(e => !e.closest('defs,clipPath,mask'))
    if (shapes.length > 5) {
      const shown = shapes.filter(e => { const b = e.getBoundingClientRect(); return (b.width || b.height) && opacityOf(e) > 0.05 }).length
      if (shown / shapes.length < 0.5) add('graphic-blank', `${shown} of ${shapes.length} shapes painted`, svg)
    }

    // Markers: a text label plus the solid circles drawn with it (a pin with its
    // number or name). Pulsing rings (faint) and dot fields (no text) are not markers.
    const texts = [...svg.querySelectorAll('text')].filter(t => (t.textContent || '').trim() && opacityOf(t) > 0.3)
    const parts = texts.map(t => ({ el: t, group: t.parentElement, r: t.getBoundingClientRect() }))
    for (const g of new Set(texts.map(t => t.parentElement))) for (const c of g.querySelectorAll(':scope > circle')) {
      const r = c.getBoundingClientRect(), k = 0.15
      if (r.width >= 10 && opacityOf(c) > 0.5) parts.push({ el: c, group: g, r: { left: r.left + r.width * k, right: r.right - r.width * k, top: r.top + r.height * k, bottom: r.bottom - r.height * k, width: r.width * (1 - 2 * k), height: r.height * (1 - 2 * k) } })
    }
    // 11. graphic-clash: a label or pin on top of another marker's label or pin
    let clashes = 0
    for (let i = 0; i < parts.length && clashes < 10; i++) for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i], b = parts[j]
      if (a.group === b.group && a.group !== svg) continue
      const area = inter(a.r, b.r)
      if (area > 16 && area > 0.15 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) { add('graphic-clash', `"${label(a.el)}" covers "${label(b.el)}"`, svg); clashes++ }
    }
    // 12. graphic-cut-off: a label or pin running past the edge of its graphic
    const clip = getComputedStyle(svg).overflow === 'visible' ? (svg.closest('figure') || svg.parentElement).getBoundingClientRect() : sr
    for (const p of parts) {
      const r = p.el.getBoundingClientRect(), o = Math.max(clip.left - r.left, r.right - clip.right, clip.top - r.top, r.bottom - clip.bottom)
      if (o > 2) add('graphic-cut-off', `"${label(p.el)}" ${Math.round(o)}px past the edge`, svg)
    }
    // 13. graphic-text-size: text inside a graphic scales with the drawing; on a phone it must read 12-22px
    if (W < 768) for (const t of texts) {
      const px = parseFloat(getComputedStyle(t).fontSize) * scale
      if (px > 22.5) add('graphic-text-size', `"${label(t)}" is ${px.toFixed(0)}px (max 22 on phones)`, svg)
    }
  }
  return out
}

// Runs at each scroll step: a graphic fully on screen for ~1s should not
// still be mostly invisible (content waiting on a long reveal delay).
function inViewChecks() {
  const out = [], H = innerHeight
  for (const f of document.querySelectorAll('main figure')) {
    const r = f.getBoundingClientRect()
    if (r.top < 0 || r.top > H * 0.6) continue
    const items = [...f.querySelectorAll('*')].filter(e => { const q = e.getBoundingClientRect(); return q.top >= 0 && q.bottom <= H && q.width * q.height > 400 && e.childElementCount === 0 })
    if (items.length < 4) continue
    const hidden = items.filter(e => { for (let x = e; x && x !== f.parentElement; x = x.parentElement) if (parseFloat(getComputedStyle(x).opacity) < 0.1) return true; return false })
    if (hidden.length / items.length > 0.3) out.push({ check: 'graphic-waiting', detail: `${hidden.length} of ${items.length} parts still invisible after 1s on screen`, where: `figure "${(f.getAttribute('aria-label') || '').slice(0, 50)}"` })
  }
  return out
}

fs.mkdirSync(OUT, { recursive: true })
// Each lane owns its own browsers: headless Chrome only fully runs one tab at a
// time, so tabs sharing a browser pause animations and screenshots (4 Nov 2026).
const CHROME_ARGS = ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
// --cookie name=value: signs the audit in, for pages behind a login (the staff pages, 7 Dec 2026).
const COOKIE = (() => { const c = arg('cookie'); if (!c) return null; const i = c.indexOf('='); return { name: c.slice(0, i), value: c.slice(i + 1) } })()
async function openPage(d, browsers) {
  if (d.engine === 'safari') {
    browsers.safari ||= webkit.launch()
    const ctx = await (await browsers.safari).newContext(d.pw)
    if (COOKIE) await ctx.addCookies([{ ...COOKIE, url: BASE }])
    const p = await ctx.newPage()
    p._close = () => ctx.close()
    return p
  }
  browsers.chrome ||= puppeteer.launch({ executablePath: CHROME, headless: true, args: CHROME_ARGS, protocolTimeout: 90000 })
  const p = await (await browsers.chrome).newPage()
  if (d.ua) await p.setUserAgent(d.ua)
  if (COOKIE) await p.setCookie({ ...COOKIE, url: BASE })
  await p.setViewport({ width: d.width, height: d.height, isMobile: d.touch, hasTouch: d.touch, deviceScaleFactor: 1 })
  p._close = () => p.close()
  return p
}
const closeAll = async browsers => { for (const k of Object.keys(browsers)) { await (await browsers[k]).close().catch(() => {}); delete browsers[k] } }
const report = []
const PARALLEL = Math.max(1, parseInt(arg('parallel', '4'), 10) || 4)
const JOBS = PAGES.flatMap(pagePath => DEVICES.map(d => ({ pagePath, d })))
const started = Date.now()
let done = 0
// Results are written after every device, so a run that is stopped part-way still leaves a report.
const savePartial = () => fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2))
async function auditOne({ pagePath, d }, browsers) {
  const p = await openPage(d, browsers)
  const errors = []
  p.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)))
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, /hydrat/i.test(m.text()) ? 2500 : 200)) })
  // Our own site and Sanity must not fail. Outside trackers often refuse test
  // browsers, so their errors are warnings, not failures.
  const warnings = []
  const ours = u => { try { const h = new URL(u).host; return h === new URL(BASE).host || /(^|\.)movingwalls\.com$|sanity\.io$/.test(h) } catch { return true } }
  p.on('response', r => { if (r.status() >= 400) (ours(r.url()) ? errors : warnings).push(`HTTP ${r.status()} ${r.url().slice(0, 160)}`) })
  const slug = (pagePath.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home') + '__' + d.name
  const failures = []
  const T = {}, t0 = Date.now(); let tl = t0; const lap = k => { const n = Date.now(); T[k] = (T[k] || 0) + n - tl; tl = n }
  try {
    await p.goto(BASE + pagePath, { waitUntil: d.engine === 'safari' ? 'networkidle' : 'networkidle2', timeout: 180000 })
  } catch (e) {
    // Don't audit Chrome's error page.
    report.push({ page: pagePath, device: d.name, group: d.group, width: d.width, failures: [{ check: 'load', detail: String(e.message).slice(0, 150) }], shots: [] })
    console.log(`FAIL  ${d.name.padEnd(17)} ${pagePath}  did not load`)
    await p._close()
    return
  }
  lap('load')
  // The cookie banner is a fixed overlay on every first visit; hide it so it doesn't cover the audit.
  await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' }).catch(() => {})
  const shots = []
  const total = await p.evaluate(() => document.documentElement.scrollHeight)
  const step = Math.round(d.height * 0.85)
  for (let y = 0, k = 0; y < total; y += step, k++) {
    await p.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y)
    await new Promise(r => setTimeout(r, 1000))
    lap('scrollWait')
    for (const f of await p.evaluate(inViewChecks)) failures.push({ ...f, detail: `${f.detail} (scroll ${y}px)` })
    // Graphics that cycle through labels show a different one each time; check them at every step.
    for (const f of await p.evaluate(staticChecks, d.touch)) if (/^graphic-(clash|cut-off|text-size)/.test(f.check)) failures.push(f)
    lap('stepChecks')
    const file = `${slug}__${String(k).padStart(2, '0')}.jpg`
    try { await p.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 60, timeout: 60000 }); shots.push(file) }
    catch (e) { failures.push({ check: 'screenshot', detail: `no screenshot at ${y}px: ${String(e.message).split(String.fromCharCode(10))[0]}` }) }
    lap('screenshot')
    if (k > 60) break
  }
  await new Promise(r => setTimeout(r, 800))
  // Step through every pickable item in each graphic (a pin, a district), as a
  // visitor would, and re-check: graphics that cycle labels must be clean in every state.
  const picks = await p.evaluate(() => [...document.querySelectorAll('main svg [style*="cursor: pointer"], main svg [style*="cursor:pointer"]')].length)
  lap('settle')
  for (let i = 0; i < picks && i < 60; i++) {
    await p.evaluate(i => { const el = [...document.querySelectorAll('main svg [style*="cursor: pointer"], main svg [style*="cursor:pointer"]')][i]; el?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })) }, i)
    await new Promise(r => setTimeout(r, 450))
    for (const f of await p.evaluate(staticChecks, d.touch)) if (/^graphic-(clash|cut-off|text-size)/.test(f.check)) failures.push(f)
  }
  lap('picks')
  failures.push(...await p.evaluate(staticChecks, d.touch))
  lap('finalChecks')
  for (const e of errors) failures.push({ check: 'console-error', detail: e })
  // de-duplicate identical findings
  const seen = new Set(), uniq = failures.filter(f => { const k = f.check + f.detail + f.where; if (seen.has(k)) return false; seen.add(k); return true })
  report.push({ page: pagePath, device: d.name, engine: d.engine, group: d.group, width: d.width, failures: uniq, warnings: [...new Set(warnings)], shots })
  console.log(`${uniq.length ? 'FAIL' : 'pass'}  ${d.name.padEnd(17)} ${pagePath}  ${uniq.length} issue(s)  ${Math.round((Date.now()-t0)/1000)}s ${shots.length} steps ${picks} picks  ` + Object.entries(T).map(([k,v])=>`${k}=${(v/1000).toFixed(1)}`).join(' '))
  await p._close()
}
// A few lanes at a time: most of each device's time is the 1s wait after every scroll, which is idle.
// A device that takes longer than DEVICE_LIMIT is recorded as a failure and its lane restarts its browsers.
const DEVICE_LIMIT = 5 * 60 * 1000
let next = 0
await Promise.all(Array.from({ length: Math.min(PARALLEL, JOBS.length) }, async () => {
  const browsers = {}
  while (next < JOBS.length) {
    const job = JOBS[next++]
    let timer
    try {
      await Promise.race([auditOne(job, browsers), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`took over ${DEVICE_LIMIT / 60000} minutes`)), DEVICE_LIMIT) })])
    } catch (e) {
      report.push({ page: job.pagePath, device: job.d.name, group: job.d.group, width: job.d.width, failures: [{ check: 'crash', detail: String(e.message || e).slice(0, 200) }], shots: [] })
      console.log(`FAIL  ${job.d.name.padEnd(17)} ${job.pagePath}  ${String(e.message || e).slice(0, 120)}`)
      await closeAll(browsers)
    } finally { clearTimeout(timer) }
    done++; savePartial()
    const el = (Date.now() - started) / 1000
    console.log(`      ${done}/${JOBS.length} done · ${Math.round(el)}s so far · about ${Math.round(el / done * (JOBS.length - done))}s left`)
  }
  await closeAll(browsers)
}))
report.sort((a, b) => JOBS.findIndex(j => j.pagePath === a.page && j.d.name === a.device) - JOBS.findIndex(j => j.pagePath === b.page && j.d.name === b.device))
savePartial()
const md = ['# Device audit', '', `${BASE} · ${new Date().toISOString()}`, '']
for (const r of report) {
  md.push(`## ${r.page} · ${r.device} · ${r.failures.length ? `FAIL (${r.failures.length})` : 'pass'}`)
  const byCheck = {}
  for (const f of r.failures) (byCheck[f.check] ||= []).push(f)
  for (const [c, fs_] of Object.entries(byCheck)) { md.push(`- **${c}** (${fs_.length})`); for (const f of fs_.slice(0, 8)) md.push(`  - ${f.detail}${f.where ? ` · ${f.where}` : ''}`) }
  for (const w of r.warnings || []) md.push(`- warning (not blocking): ${w}`)
  md.push('')
}
fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n'))
const html = `<!doctype html><meta charset=utf-8><title>Device audit</title><style>body{font:14px system-ui;margin:24px}h2{margin-top:32px}.row{display:flex;gap:8px;overflow-x:auto}img{height:420px;border:1px solid #ccc}.f{color:#b91c1c}</style>` +
  report.map(r => `<h2>${r.page} · ${r.device} <span class=${r.failures.length ? 'f' : ''}>${r.failures.length ? r.failures.length + ' issue(s)' : 'pass'}</span></h2><ul>${r.failures.slice(0, 30).map(f => `<li><b>${f.check}</b> ${f.detail} ${f.where || ''}</li>`).join('')}</ul><div class=row>${r.shots.map(s => `<img src="${s}">`).join('')}</div>`).join('')
fs.writeFileSync(path.join(OUT, 'index.html'), html)
console.log(`\nReport: ${path.join(OUT, 'report.md')}\nScreens: ${path.join(OUT, 'index.html')}`)
process.exit(report.some(r => r.failures.length) ? 1 : 0)
