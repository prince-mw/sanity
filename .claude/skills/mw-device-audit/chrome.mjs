// Where Chrome is on this computer: Windows, Mac or Linux. Set CHROME_PATH if it is somewhere else.
import fs from 'node:fs'

const places = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  process.env.HOME && `${process.env.HOME}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)

export const CHROME_PATH = places.find(p => fs.existsSync(p))
if (!CHROME_PATH && !process.argv.includes('--chrome')) {
  console.error('Google Chrome was not found. Install it, or set CHROME_PATH to where it is.')
  process.exit(2)
}
