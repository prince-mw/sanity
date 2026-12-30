# Secondary pages in every site language

30 Dec 2026, for Dg. Branch `feat/secondary-pages-translation`, from `main` (ea46a5f5).

**Problem.** The homepage, menu, footer, the 4 solution pages and the 9 product pages switch to the visitor's
language (Japanese, Korean, Chinese, Indonesian, Spanish, Portuguese). The next pages a visitor opens (About,
Our Story, OOH Formats, Locations, …) fall back to English, apart from a few buttons and filters.

**Who uses it.** Visitors who picked a language in the switcher, or whose browser language is one of the six.
The one thing: every page they reach from the menu or footer reads in their language.

**Pages (13)**
- Main: About (`/about`), Our Story (`/our-story`), Careers (`/careers`), Partners (`/partners`), Contact
  (`/contact`), OOH Formats (`/ooh-formats`), Locations (`/locations`).
- Resource lists: Blog (`/blog`), Case Studies (`/case-studies`), eBooks (`/ebooks`), Events (`/events`),
  Webinars (`/webinars`), Press & News (`/press-news`).

**Must have**
- Same method as the solution pages: one `pageTranslation` document per page and language, each entry pairs the
  English text with its translation (`usePageTr`, `getPageTranslations`). The 13 pages are added to the Studio
  page list so the team can edit wording without a code push.
- Every visible text is translated: text written in the page code and text from Studio (headings, intros,
  OOH formats and FAQs, office details labels, page buttons). Locations: headings, filters, buttons and
  **country/region names** on the cards.
- English stays exactly as today, word for word. Text with no translation shows in English, never blank.
- Never translated: "Moving Walls", product names ("MW Planner" …), partner and client names, numbers, email
  addresses, phone numbers, URLs.
- Same URL for every language. Page titles and meta descriptions stay English (search engines get English).
- No layout change: translated text fits the same boxes on phone, tablet and desktop (German-length text is
  not a concern; Spanish/Portuguese are the longest). The header rule (never wraps, all 7 languages) holds.
- Our Journey (`/our-journey`) leaves `sitemap.xml` and the HTML `/sitemap` page. Its noindex is already on in
  Sanity (Page SEO, 30 Dec). The page stays online.

**Left out**
- The articles inside the resource lists (blog posts, case studies, eBooks, events, webinars, press releases):
  titles, excerpts and pages stay English. Only the list page around them is translated.
- Job ads and the 5 partner detail pages; Privacy, Terms, Cookies; Our Journey, Platform, Community,
  Newsletter, Moving Hearts.
- Zoho forms (Dg translates them in Zoho).
- Malay, Thai and Vietnamese (not site languages).

**Translations.** Made with AI (playbook: there is no translation team). Native review by the team after
go-live (Dg, 30 Dec).

**How we know it works**
- A script lists every English text each page shows (the `__trCollect` collector) and reports any text without
  a translation per language: 0 missing.
- Checks on the translations: numbers, product and brand names unchanged; no empty entries.
- Each page opened in all 7 languages on a local production build: no English left in the page body apart from
  the "Left out" items; screenshots on phone and desktop.
- English text of all 13 pages identical to the live site.
- `sitemap.xml` and `/sitemap` no longer contain `/our-journey`; every other address still listed.
- UI review (phone, tablet, desktop), lint, then the 13-device audit before staging.

**Route.** Local → staging → new branch from `origin/main` with only these commits → `preview-prd` + audit →
Rif's go and Dg's OK → ping Lokman → `main` → `sanity deploy` (Studio page list).
