# LATAM country pages — Spanish & Portuguese translation brief

Source: `segments/<country>.json` — array of `{ id, kind, where, en }` in page order.
Output: `translations/<country>-<lang>.json` — one flat JSON object `{ "s1": "...", "s2": "...", ... }`
with EVERY id from the segments file (no missing ids, no extra ids). UTF-8, valid JSON.

## Languages
- `es` = neutral Latin American Spanish (not Spain): "ustedes", never "vosotros"; "publicidad exterior",
  "pantallas digitales", "vallas publicitarias" / "espectaculares" only on the Mexico page is fine but keep "vallas publicitarias" as the main term.
- `pt` = Brazilian Portuguese: "mídia OOH", "mídia exterior", "publicidade DOOH", "painéis digitais", "outdoor(s)" for billboards.
- Match the tone/terms of the approved Americas pages: `ref-americas-es.txt`, `ref-americas-pt.txt` (read them first).
  Approved PT phrasing includes "transparência e comprovação de resultados", "locais de grande circulação", "Moving Walls Science".

## Must keep unchanged
- Brand/product names: Moving Walls, MW Planner, MW Market, MW Activate, MW Measure, MW Science, MW Studio. Never translate or reword them ("MW Planner", never "Planificador MW").
- Acronyms OOH, DOOH, pDOOH (expand once where the English does: "Digital Out-of-Home (DOOH)" → "publicidad exterior digital (DOOH)" / "mídia exterior digital (DOOH)").
- Client brand names in `logos[].name` (coca-cola, hbo go, Netflix…) → copy exactly as is.
- `sections[0].title` ("custom html") → copy as is (internal label).
- Place names: use local spelling — es: México, Perú, Brasil, São Paulo (keep Portuguese), Bogotá, Medellín, Ciudad de México.
  pt: México, Peru, Brasil, Colômbia, Bogotá, Medellín, Cidade do México, Buenos Aires.
- Numbers, figures and "20+" stay as they are.

## HTML segments (kind "html")
Translate the text but keep every tag and attribute EXACTLY (same `<a href=... style=...>`, `<strong>`, `<br>` etc., same count, same order of links). Do not translate href/style values.
Tagged Portable Text (kind "pt") uses `<b>`, `<i>`, `<a1>`… markers — keep them the same way.

## SEO fields (seo.metaTitle, seo.metaDescription)
- metaTitle: ≤ 55 characters (pixel limit), no "Moving Walls" in the title, lead with the local search term,
  e.g. es "Publicidad DOOH y Vallas en México | Medios Exteriores", pt "Publicidade DOOH e Outdoor no Brasil | São Paulo e Rio".
- metaDescription: ≤ 150 characters, natural, includes the main cities.
- heroTitle (H1): short, local keyword-led, e.g. "Publicidad DOOH en México" / "Publicidade DOOH no México".

## Quality
Natural marketing copy a native LATAM/Brazilian marketer would write — not word-for-word. Keep meaning, claims
and hedges ("where available", "subject to…") exactly; do not add claims, prices or statistics.
After writing, re-read the file with node to confirm it parses and has every id:
`node -e "const s=require('./scripts/data/latam-translations/segments/X.json'),t=require('./scripts/data/latam-translations/translations/X-es.json');console.log(s.filter(x=>!t[x.id]).map(x=>x.id), Object.keys(t).length, s.length)"`
