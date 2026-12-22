// Full-page screenshot of a page that needs a sign-in: open the sign-in URL
// first (it sets the cookie), then the page.
//   node cookieshot.mjs <signInUrl> <pageUrl> <outFile> <width>
import puppeteer from 'puppeteer-core'
const [signIn, page, out, width] = process.argv.slice(2)
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const p = await b.newPage(); await p.setViewport({ width: Number(width) || 1280, height: 900 })
await p.goto(signIn, { waitUntil: 'networkidle2', timeout: 180000 })
await p.goto(page, { waitUntil: 'networkidle2', timeout: 180000 })
await p.evaluate(() => { for (const e of document.querySelectorAll('div')) if (getComputedStyle(e).position === 'fixed' && /cookies/i.test(e.textContent || '') && e.textContent.length < 400) e.style.display = 'none' })
await p.screenshot({ path: out, type: 'jpeg', quality: 70, fullPage: true })
console.log('saved', out)
await b.close()
