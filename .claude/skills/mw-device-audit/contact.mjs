// One contact sheet per page+device from an audit folder, so every scroll
// step can be reviewed in a single image.
//   node contact.mjs <auditDir> [columns]
import puppeteer from 'puppeteer-core'
import fs from 'fs'
import path from 'path'

const dir = path.resolve(process.argv[2])
const fixedCols = Number(process.argv[3] || 0)
// Fewer, larger frames for wide screens so text stays legible on the sheet.
const colsFor = name => fixedCols || (/desktop/.test(name) ? 3 : /tablet/.test(name) ? 5 : 8)
const groups = {}
for (const f of fs.readdirSync(dir).filter(f => /__\d+\.jpg$/.test(f)).sort()) (groups[f.replace(/__\d+\.jpg$/, '')] ||= []).push(f)

const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const p = await b.newPage()
for (const [name, files] of Object.entries(groups)) {
  const html = `<html><body style="margin:0;background:#334;font:12px system-ui;color:#fff">
    <div style="display:grid;grid-template-columns:repeat(${colsFor(name)},1fr);gap:6px;padding:6px">
    ${files.map((f, i) => `<div><div>${i}</div><img src="file:///${path.join(dir, f).replace(/\\/g, '/')}" style="width:100%;display:block"></div>`).join('')}
    </div></body></html>`
  const tmp = path.join(dir, `_${name}.html`)
  fs.writeFileSync(tmp, html)
  await p.setViewport({ width: 1800, height: 1000 })
  await p.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' })
  await p.screenshot({ path: path.join(dir, `sheet__${name}.jpg`), type: 'jpeg', quality: 70, fullPage: true })
  fs.unlinkSync(tmp)
  console.log('sheet__' + name + '.jpg', files.length, 'frames')
}
await b.close()
