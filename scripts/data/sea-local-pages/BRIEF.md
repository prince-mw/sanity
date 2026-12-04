# Brief: local-language Google Ads landing pages (Indonesian, Malay, Thai, Vietnamese)

These pages are where our local-language Google Ads send people. Google currently rates the English pages' "landing
page experience" as **below average** (Quality Score 1–5). The goal of every page: a searcher who typed one of the
ad group keywords should land on a page that, in their language, clearly uses their words and answers their search.

Inputs (this folder):
- `keywords.json`: per page, the ad groups and their exact keywords (with current Quality Score where scored).
- `segments/<page>.json`: every text on the English page, in order: `{ id, kind, where, en }`.
  `where` tells you what the text is:
  - `seo.metaTitle` / `seo.metaDescription`: the Google search snippet
  - `heroTitle`: the page H1
  - `description` / `fullDescription`: hero intro text
  - `faqs[n].question` / `.answer`: the FAQ
  - `sections[...]`, `code <h2>` / `<h3>`: section headings and body
  - `@alt`: image alt text

## Output
1. `translations/<page>.json`: `{ "<id>": "<local text>" }` for EVERY id in the page's segments file.
2. `extra/<page>.json`: `{ "faqs": [ { "question": "...", "answer": "..." } ] }`. These are 3 to 6 NEW FAQs covering
   ad-group topics the page doesn't already answer well (see the rules below).

## Writing rules
- **Write natively, around the keywords; don't translate word-for-word.** Use the exact keyword phrases people search,
  in their natural form, e.g. "sewa billboard", "harga iklan videotron", "ป้ายบิลบอร์ด", "biển quảng cáo ngoài trời".
- **Page title** (`seo.metaTitle`): 
  - lead with the page's main keyword, plus a second keyword or the location
  - **never put the brand name in the title**
  - keep it to about 50–55 Latin characters (Thai: about 40 Thai characters), so it fits ~600px
- **Meta description** (`seo.metaDescription`): about 140–155 characters (Thai about 90). Include 2–3 keywords and a
  "get a quote" call to action.
- **H1** (`heroTitle`): the main keyword of the biggest ad group plus the location. Short.
- **Section headings and intro:** work in each ad group's keywords naturally, so every ad group's topic appears in at
  least one heading or intro sentence: rental/price, digital/LED/videotron, transit, airport, malls, other cities,
  elevator (Vietnam).
- **Prices:** never state or invent a price, rate or range. Price keywords ("harga", "biaya", "ราคา", "ค่าเช่า",
  "giá", "báo giá") must be answered with a quote call to action. Examples:
  - "Harga sewa billboard tergantung lokasi, format dan durasi — minta penawaran gratis"
  - "ราคาป้ายบิลบอร์ดขึ้นอยู่กับทำเล รูปแบบ และระยะเวลา — ขอใบเสนอราคา"
  - "Báo giá biển quảng cáo ngoài trời theo vị trí và thời gian — nhận báo giá"
  Button and CTA texts should read like "Get a quote" in the language: Minta Penawaran / Dapatkan Sebut Harga /
  ขอใบเสนอราคา / Nhận báo giá.
- **Facts:** keep every number, screen count, place and inventory claim exactly as in the English. **Never claim
  inventory the English page doesn't list.** For a keyword topic with no listed inventory (Thailand: airports,
  expressways; Vietnam: airports, buses, metro; Indonesia: airports other than those listed), write the FAQ as:
  "tell us the location you want (e.g. Soekarno-Hatta / Suvarnabhumi / Tân Sơn Nhất) and our team will check
  availability across our partner network", never "we have screens at X".
- **Vietnam elevator screens:** the English page already covers them, so make them visible with the keywords
  "quảng cáo thang máy" and "màn hình quảng cáo thang máy".
- **Never translate:** Moving Walls, product names starting with "MW " (MW Planner, MW Measure…), brand and company
  names, network names (e.g. "Iconic"), mall and station proper names (keep the local official spelling, e.g.
  Pondok Indah Mall, Siam Paragon), acronyms (OOH, DOOH, pDOOH, LED, MRT, BTS, KRL, CPM, API).
- **Format:**
  - `kind: "html"` keeps every tag and attribute exactly (same tags, same count); translate only the text between them.
  - `kind: "pt"` keeps `<b>…</b>`, `<i>…</i>`, `<a1>…</a1>` tags.
  - `kind: "attr"` and `kind: "text"` are plain text.
- **Tone:** professional and helpful, for marketers and business owners. Formal address: Anda (id), anda (ms),
  คุณ with polite ครับ/ค่ะ-free business register (th), Quý khách / bạn as natural for B2B (vi).
- **Search terms used as-is:** "billboard", "LED" and "DOOH" are common search terms locally. Keep them where people
  use them (e.g. "sewa billboard", "ป้ายบิลบอร์ด", "billboard quảng cáo").

## Language notes
- **id (Indonesian):** sewa / harga / biaya billboard, iklan videotron, papan iklan digital, layar iklan LED, iklan
  bandara, iklan MRT / KRL / TransJakarta / busway, "Minta Penawaran".
- **ms (Malay):** papan iklan, sewa papan iklan, harga papan iklan, iklan billboard Malaysia, iklan bas, "Dapatkan
  Sebut Harga". Use Malaysian Malay, not Indonesian (papan iklan, bas, iklan; not "baliho"/"bus").
- **th (Thai):** ป้ายบิลบอร์ด, ป้ายโฆษณา, เช่าป้ายโฆษณา, ราคาป้ายบิลบอร์ด, จอโฆษณาดิจิตอล, โฆษณาจอ LED, สื่อโฆษณานอกบ้าน,
  โฆษณาในห้าง, โฆษณาสนามบิน, โฆษณาบนรถไฟฟ้า BTS / MRT, โฆษณาบนรถเมล์.
- **vi (Vietnamese):** quảng cáo ngoài trời, biển quảng cáo ngoài trời, billboard quảng cáo, pano quảng cáo, thuê
  biển quảng cáo, báo giá, quảng cáo màn hình LED, quảng cáo thang máy, quảng cáo sân bay / xe buýt / metro / trung
  tâm thương mại, "Nhận báo giá".

## Check before finishing
Run `node check.js <page>` in this folder until it reports 0 problems.
