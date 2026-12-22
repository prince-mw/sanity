import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 })
const errs = []
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 160)) })
p.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 140)) })
await p.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 180000 })
const h = await p.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < h; y += 800) { await p.evaluate(y => window.scrollTo(0, y), y); await new Promise(r => setTimeout(r, 200)) }
await new Promise(r => setTimeout(r, 1500))
console.log(errs.length ? errs.join('\n') : 'no console errors / failed requests')
await b.close()
