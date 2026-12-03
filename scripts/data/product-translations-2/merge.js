// Builds translations/<lang>.json for this batch = translations reused from earlier batches (<lang>.prefill.json)
// + new ones (<lang>.new.json). Portuguese and Bahasa new entries get local number format (1.245 / 98,4%),
// matching the earlier batches. Usage: node merge.js [lang ...]
const fs = require('fs');
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['ja', 'ko', 'zh', 'id', 'es', 'pt'];
const localNumbers = (t) => t
  .replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2')
  .replace(/(\d),(\d{3})(?=\D|$)/g, '$1.$2')
  .replace(/(\d)\.(\d{3}),(\d{3})/g, '$1.$2.$3');
// Strings collected from source code keep JS escapes like "—" as plain characters; the page shows the
// real character, so decode them. "finalCTA" and translation-file key names are not page text.
const decode = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const DROP_SET = new Set(['finalCTA']);
// also translation-file key names (e.g. "ui.products.aria.previous") picked up from t() calls
const DROP = { has: (s) => DROP_SET.has(s) || /^[a-z]+(\.[A-Za-z]+)+$/.test(s) };
const sources = JSON.parse(fs.readFileSync('sources.json', 'utf8'));
const merged = new Map();
for (const s of sources) {
  const en = decode(s.en);
  if (DROP.has(en)) continue;
  merged.set(en, [...new Set([...(merged.get(en) || []), ...s.pages])]);
}
fs.writeFileSync('sources.json', JSON.stringify([...merged].map(([en, pages]) => ({ en, pages })), null, 1));
for (const lang of langs) {
  const prefill = JSON.parse(fs.readFileSync(`translations/${lang}.prefill.json`, 'utf8'));
  const fresh = JSON.parse(fs.readFileSync(`translations/${lang}.new.json`, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries({ ...prefill, ...fresh })) {
    const key = decode(k);
    if (DROP.has(key)) continue;
    out[key] = decode((lang === 'pt' || lang === 'id') && k in fresh ? localNumbers(v) : v);
  }
  fs.writeFileSync(`translations/${lang}.json`, JSON.stringify(out, null, 1));
  console.log(`${lang}: ${Object.keys(prefill).length} reused + ${Object.keys(fresh).length} new → ${Object.keys(out).length}`);
}
