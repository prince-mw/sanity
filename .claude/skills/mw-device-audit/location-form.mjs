// Opens the main button on location pages and checks OUR form opens with the page's country, then sends it to a
// stand-in server and checks the country's Google Ads event. Nothing reaches the real site's API.
//   node location-form.mjs http://localhost:3320 [--no-send] [--iphone | --desktop]
import { chromium, webkit, devices } from 'playwright'
const base = process.argv[2], send = !process.argv.includes('--no-send')
const PAGES = [
  ['/locations/philippines/metro-manila', 'Philippines'], ['/locations/philippines/metro-manila/taguig', 'Philippines'],
  ['/locations/singapore/singapore', 'Singapore'], ['/locations/singapore/singapore/orchard', 'Singapore'],
  ['/locations/malaysia/johor', 'Malaysia'], ['/locations/malaysia/kuala-lumpur/bukit-bintang', 'Malaysia'],
  ['/locations/thailand/phuket', 'Thailand'], ['/locations/indonesia/bandung-city', 'Indonesia'], ['/locations/vietnam/hue', 'Vietnam'],
  ['/locations/malaysia/kuala-lumpur', 'Malaysia'], ['/locations/philippines', 'Philippines'],
]
const only = process.argv.includes('--iphone') ? 'iphone' : process.argv.includes('--desktop') ? 'desktop' : ''
let fail = 0
// Mid-screen first, as a visitor would (a phone's cookie banner can lie over the button). On the iPhone, tap the point
// on the screen: WebKit on Windows draws about one frame a second low on these long pages, so click() waits for ever.
const press = async (pg, l) => {
  await l.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  if (!(await pg.evaluate(() => navigator.maxTouchPoints > 0 || 'ontouchstart' in window))) return l.click()
  const r = await l.boundingBox(); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
}
const run = async (name, type, opts, ctxOpts) => {
  const queue = PAGES.map(x => [...x, 1])
  await Promise.all((type === webkit ? [0] : [0, 1]).map(async () => { while (queue.length) { // two WebKits at once crash on Windows
    // A fresh browser per page, like a visitor.
    const [p, country, attempt] = queue.shift(), b = await type.launch(opts), ctx = await b.newContext(ctxOpts), pg = await ctx.newPage(), bad = []
    let sent = null
    try {
      await pg.route('**/api/leads', r => { sent = JSON.parse(r.request().postData()); r.fulfill({ json: { ok: true } }) })
      await pg.route(/google-analytics|googletagmanager|doubleclick|googleadservices|clarity|facebook|linkedin/, r => r.abort()) // no test events in the real reports
      const res = await pg.goto(base + p, { waitUntil: 'load', timeout: 60000 }); if (res.status() !== 200) throw new Error('status ' + res.status())
      await pg.waitForTimeout(1500)
      await pg.evaluate(() => { window.__ev = []; const g = window.gtag; window.gtag = (...a) => { window.__ev.push(a); g?.(...a) }; const d = (window.dataLayer ??= []), q = d.push.bind(d); d.push = (...a) => { window.__ev.push(a); return q(...a) } })
      const area = p.split('/').length === 5
      const closing = pg.locator('button', { hasText: /^Contact our .* team$/ })
      if (area) {
        const t = (await closing.last().innerText()).trim(); if (t !== `Contact our ${country} team`) bad.push(`closing button says "${t}"`)
        await press(pg, closing.last()); const c = await pg.locator('[role=dialog] select[name=country]').inputValue(); if (c !== country) bad.push(`closing form country ${c}`)
        const h = await pg.locator('#lead-form-title').innerText(); if (!h.includes(country)) bad.push('closing form title ' + h)
        await pg.keyboard.press('Escape')
      }
      if (country !== 'Malaysia' && /Malaysia team/.test(await pg.locator('main, body').first().innerText())) bad.push('still says Malaysia team')
      const hero = pg.locator('section').filter({ has: pg.locator('h1') }).first().locator('button').first()
      const label = (await hero.innerText()).trim()
      await press(pg, hero)
      const sel = pg.locator('[role=dialog] select[name=country]'); await sel.waitFor({ timeout: 5000 })
      if (new URL(pg.url()).pathname !== p) bad.push('left the page: ' + pg.url())
      if (await sel.inputValue() !== country) bad.push('country ' + await sel.inputValue())
      if (await pg.locator('iframe[src*=website-lead-form], iframe[src*=zoho]').count()) bad.push('Zoho frame open')
      const title = await pg.locator('#lead-form-title').innerText()
      const box = await pg.locator('[role=dialog] > div').boundingBox(), vp = pg.viewportSize(); if (box.x < -8 /* desktop WebKit's own scrollbar; iPhones show none */ || box.x + box.width > vp.width + 1 || box.y < -1) bad.push('form off screen')
      if (send) {
        const d = pg.locator('[role=dialog]')
        for (const [n, v] of [['firstName', 'Test'], ['lastName', 'Local'], ['email', 'test@example.com'], ['company', 'Local check'], ['phone', '123456789']]) if (await d.locator(`[name=${n}]`).count()) await d.locator(`[name=${n}]`).fill(v)
        await d.locator('input[type=radio]').first().check()
        for (const s of await d.locator('select').all()) if (!(await s.inputValue())) await s.selectOption({ index: 1 })
        if (await d.locator('textarea').count()) await d.locator('textarea').first().fill('Local check')
        await d.locator('button[type=submit]').click()
        const want = 'generate_lead_' + country.toLowerCase()
        // Wait for the event itself, not a fixed time: a busy machine needs longer.
        const got = await pg.waitForFunction(w => JSON.stringify(window.__ev, (k, v) => v && typeof v === 'object' && 'length' in v ? [...v] : v).includes(w), want, { timeout: 8000 }).catch(() => null)
        if (sent?.country !== country) bad.push('sent country ' + sent?.country)
        if (!got) bad.push('no ' + want)
      }
      console.log(bad.length ? 'FAIL' : 'PASS', name, p, `"${label}" → "${title}"`, bad.join('; '))
    } catch (e) {
      // The test browser itself crashing says nothing about the page: try again, and say so. Anything else fails at once.
      if (attempt < 3 && /crashed|internal error|has been closed/.test(e.message)) { console.log('RETRY', name, p, 'the test browser crashed'); queue.push([p, country, attempt + 1]); await b.close().catch(() => {}); continue }
      bad.push(e.message.split('\n')[0]); console.log('FAIL', name, p, bad.join('; ')) }
    if (bad.length) fail++
    await b.close()
  } }))
}
// The moment the button responds, before the page has settled: it must be our form, never an empty or Zoho pop-up.
const early = async () => {
  const b = await webkit.launch()
  for (const [p, country] of [PAGES[0], PAGES[4], PAGES[9], PAGES[4]]) {
    const ctx = await b.newContext(devices['iPhone 13']), pg = await ctx.newPage()
    await pg.route(/google|doubleclick|clarity|facebook|linkedin/, r => r.abort())
    await pg.addInitScript(() => { const iv = setInterval(() => { const e = document.querySelector('h1')?.closest('section')?.querySelector('button'); if (e && Object.keys(e).some(k => k.startsWith('__reactProps'))) { clearInterval(iv); e.click() } }, 5) })
    await pg.goto(base + p, { waitUntil: 'load', timeout: 60000 })
    const got = await pg.locator('[aria-labelledby=lead-form-title] select[name=country]').inputValue({ timeout: 6000 }).catch(() => 'no form')
    const frame = await pg.locator('[data-form-popup]').count(), ok = got === country && !frame
    if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', 'earliest click', p, got, frame ? 'other pop-up open' : ''); await ctx.close()
  } await b.close()
}
// One browser type at a time, for the same reason.
if (only !== 'iphone') await run('desktop Chrome', chromium, { channel: 'chrome' }, { viewport: { width: 1440, height: 900 } })
if (only !== 'desktop') await run('iPhone Safari', webkit, {}, devices['iPhone 13'])
if (only !== 'desktop') await early() // after the others: a busy machine makes its timing meaningless
console.log(fail ? `${fail} FAILED` : 'ALL PASS'); process.exit(fail ? 1 : 0)
