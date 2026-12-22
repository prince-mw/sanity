// Prints the full hydration-mismatch message for one page on a phone.
//   node hydration.mjs http://localhost:3200/locations/malaysia
import puppeteer from 'puppeteer-core'
const url = process.argv[2]
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const p = await b.newPage()
p.on('console', m => { if (/hydrat/i.test(m.text())) console.log(m.text().slice(0, 4000)) })
p.on('pageerror', e => console.log(String(e.message || e).slice(0, 4000)))
await p.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36')
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 })
await new Promise(r => setTimeout(r, 2000))
await b.close()
