// node validate.js <lang> — checks translations/<lang>.json against sources.json
const fs = require('fs');
const lang = process.argv[2];
const src = require('./todo.json');
const tr = JSON.parse(fs.readFileSync(`translations/${lang}.new.json`, 'utf8'));
const SCRIPT = { ja: /[\u3040-\u30ff\u4e00-\u9fff]/, zh: /[\u4e00-\u9fff]/, ko: /[\uac00-\ud7af]/ }[lang];
const KEEP = /^(Google Display & Video 360|MW [A-Za-z]+|Moving Walls|OOH|DOOH|pDOOH|API|ROI|ROAS|eCPM|KPI|CPM|DSP|SSP|SDK|AI|[A-Z0-9][A-Za-z0-9&.+\- ]{0,14})$/;
const nums = (s) => (s.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, ''));
const problems = [];
for (const { en } of src) {
  const t = tr[en];
  if (typeof t !== 'string' || !t.trim()) { problems.push(`MISSING: ${en.slice(0, 70)}`); continue; }
  if (SCRIPT && !SCRIPT.test(t) && !KEEP.test(en)) problems.push(`NO ${lang} SCRIPT: ${en.slice(0, 50)} → ${t.slice(0, 50)}`);
  if (!SCRIPT && t === en && !KEEP.test(en) && /[a-z]{3,} [a-z]{3,}/i.test(en)) problems.push(`UNCHANGED: ${en.slice(0, 70)}`);
  for (const n of nums(en)) if (n.length >= 2 && !t.replace(/[,，]/g, '').includes(n.replace(/,/g, '')) && !/[万億亿억]/.test(t)) problems.push(`NUMBER ${n} missing: ${en.slice(0, 50)} → ${t.slice(0, 60)}`);
  if (SCRIPT) { const left = t.match(/[A-Za-z]{3,}(?: [a-z]{3,}){2,}/); if (left) problems.push(`ENGLISH LEFT "${left[0]}": ${t.slice(0, 60)}`); }
}
for (const k of Object.keys(tr)) if (!src.find((s) => s.en === k)) problems.push(`EXTRA KEY: ${k.slice(0, 60)}`);
console.log(`${lang}: ${src.length} sources, ${problems.length} problems`); problems.slice(0, 50).forEach((p) => console.log('  ' + p));
process.exitCode = problems.length ? 1 : 0;
