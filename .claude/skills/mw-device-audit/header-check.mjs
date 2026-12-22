// The site header at every desktop width, in every language: logo visible, buttons on one line, nothing past the edges.
//   node header-check.mjs <base> [path] [screenshotDir]
// Found 30 Nov 2026: at 1024-1279 the logo shrank to nothing and the buttons wrapped; audit.mjs passes that.
import puppeteer from 'puppeteer-core'
const [base, path = '/locations/malaysia/kuala-lumpur', out] = process.argv.slice(2)
const WIDTHS = [768, 1023, 1024, 1060, 1100, 1180, 1240, 1279, 1280, 1366, 1440, 1536, 1920]
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] })
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 800 })
await p.setRequestInterception(true)
p.on('request', r => (/clarity|google-analytics|googletagmanager|aplo|openfreemap|_next\/image/.test(r.url()) ? r.abort() : r.continue()))
await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 120000 }); await new Promise(r => setTimeout(r, 5000))
const measure = () => p.evaluate(() => {
  const h = document.querySelector('header'), vis = e => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, h: r.height } }
  const nav = h.querySelector('nav'), cs = getComputedStyle(nav), edge = { l: nav.getBoundingClientRect().left + parseFloat(cs.paddingLeft), r: nav.getBoundingClientRect().right - parseFloat(cs.paddingRight) }
  const logo = box(h.querySelector('img')), row = nav.firstElementChild
  const items = [...row.querySelectorAll('a,button')].filter(vis).filter(e => !e.querySelector('img')).map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 22), ...box(e), lines: Math.round((e.getBoundingClientRect().height - parseFloat(getComputedStyle(e).paddingTop) - parseFloat(getComputedStyle(e).paddingBottom)) / (parseFloat(getComputedStyle(e).lineHeight) || 20)) }))
  const bad = []
  if (logo.w < 55) bad.push(`logo ${Math.round(logo.w)}px wide`)
  for (const i of items) { if (i.r > edge.r + 1) bad.push(`"${i.t}" ${Math.round(i.r - edge.r)}px past the edge`); if (i.l < logo.r - 1) bad.push(`"${i.t}" over the logo`); if (i.lines > 1 && i.t) bad.push(`"${i.t}" on ${i.lines} lines`) }
  const s = [...items].sort((a, c) => a.l - c.l); for (let k = 1; k < s.length; k++) if (s[k].l < s[k - 1].r - 1 && s[k].l > s[k - 1].l) bad.push(`"${s[k].t}" overlaps "${s[k - 1].t}"`)
  return { bad, logo: Math.round(logo.w), spare: Math.round(Math.min(...items.map(i => i.l)) - logo.r), instant: items.some(i => /proposal|提案|Instant/i.test(i.t)), lang: document.documentElement.lang }
})
let fails = 0
const run = async name => { for (const w of WIDTHS) { await p.setViewport({ width: w, height: 800 }); await new Promise(r => setTimeout(r, 350)); const m = await measure(); if (m.bad.length) { fails++; console.log(`FAIL ${name} ${w}: ${[...new Set(m.bad)].join('; ')}`) } else console.log(`ok   ${name} ${w} logo ${m.logo}px gap ${m.spare}px${m.instant ? ' · Instant proposal' : ''}`)
  if (out && (w === 1024 || w === 1100 || w === 1280)) await p.screenshot({ path: `${out}/header-${name}-${w}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: w, height: 80 } }) } }
for (const l of ['en', 'id', 'es', 'pt', 'ja', 'ko', 'zh']) {
  await p.setCookie({ name: 'locale', value: l, url: base })
  await p.setViewport({ width: 1366, height: 800 }); await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 120000 }); await new Promise(r => setTimeout(r, 4000))
  await run(l)
}
await b.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0)
