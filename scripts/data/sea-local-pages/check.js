// node check.js <page>   (page = indonesia | indonesia_jakarta | malaysia | thailand | thailand_bangkok | vietnam)
// Checks translations/<page>.json + extra/<page>.json against segments/<page>.json and the ad keywords.
const fs = require('fs');
const page = process.argv[2];
const segs = require(`./segments/${page}.json`);
const tr = JSON.parse(fs.readFileSync(`translations/${page}.json`, 'utf8'));
const extra = fs.existsSync(`extra/${page}.json`) ? JSON.parse(fs.readFileSync(`extra/${page}.json`, 'utf8')) : { faqs: [] };
const kwPage = require('./keywords.json')[page.replace('_', '/')];
const lang = kwPage.lang;
const strip = (k) => k.replace(/\s*\(QS[^)]*\)\s*$/, '').toLowerCase();
const groups = Object.fromEntries(Object.entries(kwPage.adGroups).map(([g, ks]) => [g, ks.map(strip)]));
const tags = (s) => (s.match(/<\/?[a-zA-Z][a-zA-Z0-9:]*(?:\s[^>]*)?>/g) || []).map((t) => t.replace(/\s+/g, ' ')).sort().join('');
const plain = (s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const P = [];

for (const s of segs) {
  const t = tr[s.id];
  if (typeof t !== 'string' || !t.trim()) { P.push(`${s.id} missing`); continue; }
  if ((s.kind === 'html' || s.kind === 'pt') && tags(s.en) !== tags(t)) P.push(`${s.id} [${s.where}] tags differ`);
  if (lang === 'th' && !/[฀-๿]/.test(plain(t)) && /[a-z]{3,} [a-z]{3,}/i.test(s.en)) P.push(`${s.id} [${s.where}] no Thai text: ${plain(t).slice(0, 50)}`);
  if (lang !== 'th') {
    const en = (plain(t).match(/\b(the|and|with|your|our|from|that|this|into|across)\b/gi) || []).length;
    if (en >= 2) P.push(`${s.id} [${s.where}] looks English: ${plain(t).slice(0, 60)}`);
  }
  // never invent prices: currency amounts in the local text that aren't in the English
  const money = plain(t).match(/(Rp\.?\s?\d|RM\s?\d|฿\s?\d|\d[\d.,]*\s?(?:บาท|đồng|VNĐ|VND|ringgit|rupiah)|\$\s?\d)/gi) || [];
  for (const m of money) if (!s.en.includes(m.replace(/\s/g, ''))) P.push(`${s.id} [${s.where}] price-like text "${m}" — prices must not be stated`);
}
for (const id of Object.keys(tr)) if (!segs.find((s) => s.id === id)) P.push(`${id} not in segments`);

const byWhere = (re) => segs.filter((s) => re.test(s.where)).map((s) => plain(tr[s.id])).join(' \n ');
const title = byWhere(/^seo\.metaTitle$/);
const desc = byWhere(/^seo\.metaDescription$/);
const h1 = byWhere(/^heroTitle$/);
const all = [...segs.map((s) => plain(tr[s.id])), ...(extra.faqs || []).flatMap((f) => [f.question, f.answer])].join(' \n ').toLowerCase();
const allKw = Object.values(groups).flat();

if (!title) P.push('no seo.metaTitle on this page — tell me (I will add one)');
else {
  if (/moving\s*walls/i.test(title)) P.push(`title contains the brand name: "${title}"`);
  const max = lang === 'th' ? 45 : 60;
  if ([...title].length > max) P.push(`title too long (${[...title].length} > ${max}): "${title}"`);
  if (!allKw.some((k) => title.toLowerCase().includes(k))) P.push(`title has none of the exact keywords: "${title}"`);
}
if (desc) {
  const max = lang === 'th' ? 110 : 160;
  if ([...desc].length > max) P.push(`description too long (${[...desc].length} > ${max})`);
}
if (h1 && !allKw.some((k) => h1.toLowerCase().includes(k))) P.push(`H1 has none of the exact keywords: "${h1}"`);
for (const [g, ks] of Object.entries(groups)) {
  const found = ks.filter((k) => all.includes(k));
  if (found.length < Math.min(2, ks.length)) P.push(`ad group "${g}": only ${found.length} of its keywords appear on the page (${found.join(', ') || 'none'}) — need at least ${Math.min(2, ks.length)}`);
}
const nFaq = (extra.faqs || []).length;
if (nFaq < 3 || nFaq > 6) P.push(`extra FAQs: ${nFaq} (need 3–6)`);
for (const f of extra.faqs || []) if (!f.question || !f.answer) P.push('extra FAQ missing question/answer');

console.log(`${page}: ${segs.length} texts, ${nFaq} extra FAQs, ${P.length} problems`);
console.log(`  title: ${title}\n  H1:    ${h1}`);
for (const [g, ks] of Object.entries(groups)) console.log(`  ${g}: ${ks.filter((k) => all.includes(k)).length}/${ks.length} keywords on page`);
P.slice(0, 40).forEach((p) => console.log('  - ' + p));
process.exitCode = P.length ? 1 : 0;
