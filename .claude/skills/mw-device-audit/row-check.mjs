// Uneven card rows and clipped buttons, by measuring the page.
//   node row-check.mjs <base> <path,path,...> [width,width,...]
// Uneven = a group of 2-12 cards whose last row leaves an empty slot (a long filterable site list may end short;
// it is reported as "list" and does not fail). Clipped = a button whose content is wider than its inside.
// Found 30 Nov 2026: audit.mjs passes both.
import puppeteer from 'puppeteer-core'
const [base, paths, widths = '390,768,820,1024,1180,1280,1366'] = process.argv.slice(2)
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] })
let fails = 0
for (const path of paths.split(',')) {
  const p = await b.newPage(); await p.setRequestInterception(true)
  p.on('request', r => (/clarity|google-analytics|googletagmanager|aplo|openfreemap|\/_next\/image|\.(png|jpe?g|avif|webp)(\?|$)/.test(r.url()) ? r.abort() : r.continue()))
  await p.setViewport({ width: 1366, height: 900 }); await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 120000 }); await new Promise(r => setTimeout(r, 4000))
  for (const w of widths.split(',').map(Number)) {
    await p.setViewport({ width: w, height: 900 }); await new Promise(r => setTimeout(r, 900))
    const found = await p.evaluate(() => {
      const out = [], main = document.querySelector('main') ?? document.body, seen = new Set()
      for (const g of main.querySelectorAll('div,ul,dl')) {
        if (g.closest('header,footer,nav,details,[role=dialog]')) continue
        const cs = getComputedStyle(g); if (!(cs.display === 'grid' || (cs.display === 'flex' && cs.flexWrap === 'wrap'))) continue
        const kids = [...g.children].filter(k => k.getBoundingClientRect().width > 0 && k.getBoundingClientRect().height > 50)
        if (kids.length < 2) continue
        const R = kids.map(k => k.getBoundingClientRect()), rows = []
        for (const r of R) { const x = rows.find(y => Math.abs(y.top - r.top) < 6); x ? x.r.push(r) : rows.push({ top: r.top, r: [r] }) }
        if (rows.length < 2 || rows[0].r.length < 2) continue
        const span = x => Math.max(...x.r.map(r => r.right)) - Math.min(...x.r.map(r => r.left)), first = span(rows[0]), last = span(rows[rows.length - 1])
        if (cs.display === 'grid' && cs.gridTemplateColumns.split(' ').length === 12) continue
        const L0 = Math.min(...rows[0].r.map(r => r.left)), R0 = Math.max(...rows[0].r.map(r => r.right)), L1 = Math.min(...rows[rows.length - 1].r.map(r => r.left)), R1 = Math.max(...rows[rows.length - 1].r.map(r => r.right))
        const centred = kids.length > 6 && Math.abs((L1 - L0) - (R0 - R1)) < 12
        if (first - last > 20 && !centred) { const h = g.closest('section,article')?.querySelector('h1,h2,h3')?.textContent?.trim().slice(0, 44) ?? ''; const list = !!g.querySelector('[id^="site-"]') && kids.length > 3
          const k = h + rows.map(x => x.r.length).join('+'); if (!seen.has(k)) { seen.add(k); out.push({ list, t: `${list ? 'list' : 'ROW '} "${h}" ${rows.map(x => x.r.length).join('+')}` }) } }
      }
      let clipped = 0, ex = ''
      for (const x of main.querySelectorAll('button,a')) { const r = x.getBoundingClientRect(); if (!r.width || x.closest('header,footer,[role=dialog]') || !x.textContent.trim()) continue
        const range = document.createRange(); range.selectNodeContents(x); const c = range.getBoundingClientRect(), cs = getComputedStyle(x), pad = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth)
        const icon = [...x.querySelectorAll('svg')].some(s => parseFloat(getComputedStyle(s).width) < 10)
        if (cs.whiteSpace === 'nowrap' && (c.right > r.right - Math.min(pad, 4) || icon)) { clipped++; ex ||= x.textContent.trim().slice(0, 30) + (icon ? ' (icon squeezed)' : '') } }
      if (clipped) out.push({ t: `CLIP ${clipped} buttons, e.g. "${ex}"` })
      const over = document.documentElement.scrollWidth - innerWidth; if (over > 0) out.push({ t: `SIDEWAYS ${over}px` })
      return out
    })
    const bad = found.filter(f => !f.list); fails += bad.length
    if (found.length) console.log(`${path.replace('/locations/malaysia', '') || '/'} @${w}: ${found.map(f => f.t).join(' | ')}`)
  }
  await p.close()
}
await b.close(); console.log(fails ? `${fails} problems` : 'all rows full, no clipped buttons'); process.exit(fails ? 1 : 0)
