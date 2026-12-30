// Builds translations/<lang>.json = translations reused from earlier sets (<lang>.prefill.json)
// + new ones (<lang>.new.json), limited to the strings in sources.json. Usage: node merge.js [lang ...]
const fs = require('fs');
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['ja', 'ko', 'zh', 'id', 'es', 'pt'];
const sources = JSON.parse(fs.readFileSync('sources.json', 'utf8'));
for (const lang of langs) {
  const prefill = JSON.parse(fs.readFileSync(`translations/${lang}.prefill.json`, 'utf8'));
  const fresh = fs.existsSync(`translations/${lang}.new.json`) ? JSON.parse(fs.readFileSync(`translations/${lang}.new.json`, 'utf8')) : {};
  const all = { ...prefill, ...fresh };
  const out = {};
  for (const { en } of sources) if (all[en]) out[en] = all[en];
  fs.writeFileSync(`translations/${lang}.json`, JSON.stringify(out, null, 1));
  console.log(`${lang}: ${Object.keys(prefill).length} reused + ${Object.keys(fresh).length} new → ${Object.keys(out).length}/${sources.length}`);
}
