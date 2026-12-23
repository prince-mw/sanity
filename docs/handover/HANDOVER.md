# Website handover: location pages, proposals, mock-ups, staff dashboard

**From:** Rif · **To:** Dinesh · **Date:** 22 Dec 2026
**Status:** live on movingwalls.com since 21 Dec 2026 (release `4d5e3e36`)

From today **Dinesh owns this code**: the inventory location pages, the proposal tool, the ad mock-up,
the website's own lead form and the staff dashboard. Rif keeps one piece until it ships, **Release 2**
(CRM follow-up: auto-reply, lead → deal, email from the dashboard with an AI draft); after that it
comes to Dinesh too. **Release 3** (replace the Zoho forms site-wide with the website's own form) is
also Rif's (changed 22 Dec 2026, so Dinesh can add countries); it follows Release 2.

> This repo is **public**. Nothing in this folder may hold a key, token, password, price or personal
> data. Secrets live only in Amplify (ask Lokman). Inventory data with prices stays in the git-ignored
> `.inventory*` folders.

Contents: [1 What is live](#1-what-is-live) · [2 How the pages are made](#2-how-the-location-pages-are-made) ·
[3 Branches and deploy](#3-branches-and-deploy) · [4 Add a country](#4-add-a-new-country) ·
[5 Language pages](#5-language-pages-first-job) · [6 Leads, CRM, Cliq](#6-leads-zoho-crm-and-cliq) ·
[7 Staff dashboard](#7-staff-dashboard) · [8 Settings (env vars)](#8-settings-env-vars) ·
[9 Open items](#9-open-items) · [10 How to work](#10-how-to-work-on-this-repo) · [11 People](#11-who-to-ask)

---

## 1. What is live

| What | Where | Notes |
|---|---|---|
| Country, city, area and site pages for **Malaysia, Singapore, Indonesia, Thailand, Philippines, Vietnam** | `/locations/<country>`, `/<city>`, `/<area>`, `/<city>/<site>` | Generated from the Inventory API. Every other country still uses the old CMS pages, untouched |
| Instant proposal | `/proposals/new`, `/proposals/demo`, `/proposals/<id>` | No prices shown. Saved as Sanity `proposal` docs |
| Ad mock-up | `/mockup` and the mock-up on every site page | One site per person; more screens through a proposal |
| The website's own lead form | Location pages (6 countries) | Goes to Zoho CRM + Sanity `leadSubmission` + a Cliq post |
| Staff dashboard | `/staff/login` → `/staff/enquiries`, `/staff/mockups`, `/staff/proposals` | Any `@movingwalls.com` address signs in with an emailed link |
| AI class points | `/staff/class` | Groups, showcase vote and scoreboard for the company AI classes. Same staff sign-in; rules in `PLAYBOOK.md` §5b. On `staging` only until Rif says yes |
| Inventory hygiene page | `/staff/inventory` | Sites held back (no photo, bad pin) and staff corrections |

Not changed: home, blog, team pages, every non-inventory country page, the Zoho forms elsewhere on the site.

## 2. How the location pages are made

```
Inventory API ──(build: scripts/inventory-amplify.sh → inventory-pull.mjs)──▶ .inventory/*.json
      └─ packed into .inventory-server/*.gz (inventory-pack.mjs, inventory-prebuild.ts)
            └─ read by src/lib/inventory/snapshot.ts ──▶ pages
```

- **No page calls the API.** The Amplify build pulls each country once (Malaysia ~30 min the first
  time) and the pages read the snapshot. A new build = fresh data. A failed pull keeps the last one;
  no key = the built-in sample sites.
- **Which API:** `staging` → staging API (test data, noindex); `main` and `preview-prd` → production API.
  Any other branch → sample data. Set in `scripts/inventory-amplify.sh`.
- **What shows:** only `active` + `public` + not archived, **with a photo**, not a test record
  (`TEST_NAME` in `normalize.ts`, list in `src/data/test-records.ts`). Prices and media owners are
  dropped before anything reaches a page (`toPublicSite()`).
- **Places** (cities and areas) come from each site's map point, never from a hand list:
  `mapCities` / `mapLevels` in `src/lib/inventory/normalize.ts`. Malaysia also has an approved plan
  (`PLACE_PLANS` in `src/data/place-names.ts`): one card per state plus the big cities.
  English names: `PLACE_NAMES`. Map-point lookups are cached in `src/data/map-places-<c>.json`,
  OpenStreetMap addresses in `src/data/map-addresses-<c>.json`.
- **Text:** a written guide wins if there is one (`src/data/country-guide-drafts.ts`,
  `city-guide-drafts.ts`, `area-guide-drafts.ts`, `*-batch-1.ts`); otherwise
  `src/lib/location/generatedGuide.ts` writes it from the sites (counts and names only, nothing the
  data doesn't show). Every page has 150+ words of its own.
- **Template = Kuala Lumpur.** KL's city, area and site pages were approved on 30 Nov; every other
  place must have the same sections in the same order. One section per topic, site links
  `/locations/{country}/{city}/{site}` (max 70 characters), old links redirect.
- **Switch per country:** `inventoryCountry(slug)` in `src/lib/inventory/source.ts`. A slug that isn't
  an inventory country renders the old pages (`legacyCountry.tsx` / `legacyCity.tsx`, copies of main's
  pages: copy again if main's change).

## 3. Branches and deploy

| Branch | Site | Data | Who pushes |
|---|---|---|---|
| `staging` | stg.movingwalls.com | staging API, noindex | Dinesh, after the checks in §10 |
| `preview-prd` | private, password-protected copy on the production Amplify app | production API | Push here to check real inventory before `main` |
| `main` | movingwalls.com | production API | Dinesh, after staging + preview-prd pass and the reviewer's OK |

- A build takes ~12 minutes on preview-prd and longer on main. Amplify swaps versions in one go, so the
  live site never goes down during a build; a failed build keeps the old version live.
- **Server settings only reach the site if `amplify.yml` echoes them into `.env.production`.** Adding a
  setting in the Amplify console is not enough (this is why the Cliq posts were missing on 21 Dec).
  `NEXT_PUBLIC_*` values are baked in at build time.
- `INVENTORY_API_KEY` is the exception: it is read only by the build script and must **never** be
  echoed. It can edit and delete inventory.
- Lint runs inside `next build`: run `npx next lint --dir src` before pushing, or the build fails and the
  old version silently stays live.

## 4. Add a new country

The inventory decides what exists. Steps the code needs (slug = the `/locations/<slug>` key):

1. **API:** the country has active, public sites with photos in the production Inventory API (ask
   Sandeep's team). Check with `INVENTORY_API_URL=<api> npm run inventory:pull -- <slug>` locally.
2. **Build:** add the slug to the `for c in …` loop in `scripts/inventory-amplify.sh`. Big countries
   make the build slow (Vietnam's first pull was 38 min). Two limits, both checked with Lokman before the first
   push: build time (120 min on staging; six countries already take 41–43 min, Vietnam 25 of it) and build size (220 MiB,
   can't be raised; about 98 MB used on 22 Dec 2026). Do step 3 first, and push it together with the loop change.
3. **Map points:** after a local pull, save `.inventory/resolved-<slug>.json` as
   `src/data/map-places-<slug>.json` and commit it, so the build skips the lookups. Optional:
   `node scripts/inventory-addresses.mjs <slug> --code` for `map-addresses-<slug>.json` (OpenStreetMap,
   4 requests a minute, run by hand only).
   A very large country can be pulled in part: `INVENTORY_TYPES=digital` and `INVENTORY_PHOTO_ONLY=1`
   (India: digital sites with a photo, on staging only, spec in `docs/specs/india-location-pages.md`).
4. **Names and places:** add `PLACE_NAMES[<slug>]` for English names if the API's are local; a
   `PLACE_PLANS` entry only if the country needs Malaysia-style state cards.
5. **Text:** optional written guides in the guide-draft files; without them the generated guide fills
   every page.
6. **Proposals:** add `BAND_MONEY[<slug>]` in `src/lib/proposal/markets.ts` (else budgets show in USD)
   and the ISO code in `src/app/proposals/new/page.tsx`. The market list itself comes from the
   inventory.
7. **Leads:** the slug must be in `MARKET_COUNTRIES` with a market lead in `src/lib/staff/people.ts`
   (else leads go to Rif as fallback). If the CRM spells the country differently, add it to
   `SLUG_ALIAS` in `src/lib/staff/leadsStore.ts` and check `src/lib/crmCountries.ts`.
8. **Sanity:** a `location` document must exist for the slug (hero, SEO fields).
9. **Check:** `npm run inventory:check -- <slug>` must pass, plus `npx tsx src/lib/inventory/places.check.ts <slug>`.
10. Staging → audit (§10) → preview-prd → main.

## 5. Language pages (first job)

Today `/locations/malaysia-ms`, `vietnam-vi`, `indonesia-id`, `thailand-th` (and `indonesia-id/jakarta`,
`thailand-th/bangkok`) are **still the old design**: Sanity `location`/`city` docs seeded by
`scripts/seed-sea-local-pages.mjs` (copy in `scripts/data/sea-local-pages/`), rendered through
`legacyCountry.tsx` / `legacyCity.tsx`. Only their lead form is new: it speaks the page's language
(`src/lib/leadFormText.ts`, on `staging`, not yet on `main`).

**Rif's decision:** the language pages must follow the new SEA template. Rebuilding them touches:
routing (`inventoryCountry()` must strip the `-ms/-vi/-id/-th` suffix), the guides and
`generatedGuide.ts` (English only today), the city/area/site routes, proposal promo text,
`NOT_A_COUNTRY` in `src/lib/proposal/marketsData.ts`, hreflang groups in
`src/lib/locationLanguageGroups.ts`, and the seed script's data. Translations are done with AI (there is
no translation team). Spec it first (§10).

## 6. Leads, Zoho CRM and Cliq

- **`/api/leads`** (`src/app/api/leads/route.ts`): required first name, company, country, email, phone
  (5+ digits), business type, interest, and a message for enquiries. Hidden `website` field = honeypot;
  a submit under 2.5 s after the form opened is silently dropped.
- Order: save Sanity `leadSubmission` → create the Zoho lead (`src/lib/zoho-crm.ts`, source
  "Website / Webform", assignment rule `ZOHO_LEAD_RULE_ID`) → attach the mock-up → read the owner →
  post to Cliq (`src/lib/staff/notify.ts`, channel #Website Leads).
- `@movingwalls.com` addresses are testers. A mock-up or proposal sign-up unlocks the tool and saves nothing. An enquiry is saved (the dashboard marks it Test) and still creates a CRM lead, but posts nothing to Cliq (unless `CLIQ_POST_TESTS=1`).
- Email is unique in this CRM. When someone who is already a lead sends the form again, `createLead` adds the new request on top of that lead's Description instead of making a second lead (Modified Time and Last Activity Time move to now; Created Time can't). It never drops the email to get round the duplicate.
- Proposal and mock-up fields on Leads (created 22 Dec 2026): `Proposal_URL`, `Proposal_Status`, `Proposal_Note`,
  `Mockup_Site`, `Mockup_URL`. Don't rename their API names. A field the CRM doesn't have is dropped without an error.
- **Market leads** are in `src/lib/staff/people.ts` (copied from the internal team list; keep it in
  step by hand). Cliq posts tag the market lead by the work email in `people.ts` (`{@email}`), so keep it correct.
- The Zoho self-client and the Cliq webhook token belong to Rif's account. They keep working; if Rif
  leaves, they must be re-created under another account and Lokman swaps the values in Amplify.

## 7. Staff dashboard

- Sign-in: `/staff/login` emails a link (Amazon SES, `STAFF_MAIL_FROM`), valid 20 min; the session lasts
  30 days; 5 links an hour max. Links in emails always point to the site's own address
  (`src/lib/siteAddress.ts`): never build links from `req.url` (on Amplify it says localhost).
- Tabs: Enquiries, Mock-ups, Proposals. Follow-up status per item: New / Replied / Deal / Not a lead
  (`src/lib/staff/leadsStore.ts`). Overdue = still New after one working day (Malaysia time).
- **Reminders:** `/api/staff/reminders?key=<REMINDER_SECRET>` posts overdue items to Cliq. It is
  called every hour, Mon–Fri, by a scheduler on Lokman's side (AWS EventBridge), not by GitHub.
- **Automatic deals** run in the same call (`src/lib/staff/deals.ts`; rules in `PLAYBOOK.md` §5). Off until
  `AUTO_DEALS_SINCE` is set, and they need a Zoho refresh token with the scopes listed in `src/lib/zoho-crm.ts`.
- **Reply** (`src/components/staff/ReplyButton.tsx`, `src/lib/staff/reply.ts`): an AI draft, checked and sent by a person.
- Sample data (3 per market) shows on staging and preview only, never on movingwalls.com
  (`showSamples()` in `src/lib/staff/leadsStore.ts`).

## 8. Settings (env vars)

Names only. Values are in Amplify (per branch); ask Lokman.

| Feature | Variables | In `amplify.yml`? |
|---|---|---|
| Sanity | `SANITY_API_TOKEN` (needs write), `SANITY_API_READ_TOKEN`, `SANITY_PREVIEW_SECRET`, `SANITY_WEBHOOK_SECRET`, `NEXT_PUBLIC_SANITY_*` | yes |
| Zoho CRM | `ZOHO_CRM_CLIENT_ID`, `ZOHO_CRM_CLIENT_SECRET`, `ZOHO_CRM_REFRESH_TOKEN`, `ZOHO_ACCOUNTS_URL`, `ZOHO_API_URL`, `ZOHO_LEAD_RULE_ID` | yes (empty URLs fall back to the defaults) |
| Cliq | `CLIQ_WEBHOOK_URL`, `REMINDER_SECRET` | yes (since 21 Dec) |
| Deals and replies (Release 2) | `AUTO_DEALS_SINCE` (ISO time; empty = off), `LEAD_MAIL_FROM` (empty = off), `LEAD_MAIL_CC` | yes (since 22 Dec) |
| Sign-in and cookies | `MOCKUP_COOKIE_SECRET`, `MOCKUP_TESTER_KEY` (preview only), `STAFF_MAIL_FROM`, `STAFF_MAIL_REGION` | yes. `STAFF_COOKIE_SECRET` / `PROPOSAL_COOKIE_SECRET` are not echoed and fall back to `MOCKUP_COOKIE_SECRET` |
| AI and photos | `ANTHROPIC_API_KEY` (mock-up screen corners, place names), `PEXELS_API_KEY` | yes |
| Inventory | `INVENTORY_API_KEY` (build only, **never echo**), `INVENTORY_API_URL`, `INVENTORY_BUCKET` (optional) | key: no, on purpose |
| Local only | `INVENTORY_PREVIEW=1`, `INVENTORY_SHOW_AS_LIVE=1`, `PROPOSAL_STORE=file` | never on a server |

## 9. Open items

| # | Item | Owner |
|---|---|---|
| 1 | Rebuild the language pages (ms, vi, id, th) on the SEA template (§5). The two lead-form language commits are on `staging` only; fold them in | Dinesh |
| 2 | Release 3: replace the Zoho forms site-wide with the website's own form (forms only, no other page changes) | Rif |
| 3 | Release 2: CRM auto-reply, automatic lead → deal (rule in `PLAYBOOK.md` §5), email from the dashboard with an AI draft | Rif, then Dinesh |
| 4 | Done 22 Dec: Cliq posts tag the market lead by work email | Rif |
| 5 | Confirm a real lead posts to #Website Leads on production, and that the hourly reminder runs | Lokman, Rif |
| 6 | React hydration warning #418 on Ho Chi Minh City pages | Dinesh |
| 7 | `/proposals/demo/edit` is 5.6 MB: trim | Dinesh |
| 8 | Data issues for onboarding (Sandeep's team): odd site sizes, a cinema photo, wrong pins, Penang points without a state | Rif → onboarding |
| 9 | Proposal uploads over 4.5 MB need a direct upload (S3 pre-signed URL) | Dinesh + Lokman |
| 10 | Country landmark photos are hot-linked from Wikimedia (`place-photos.ts`): move to Sanity | Dinesh |
| 11 | `README.md` is out of date (says Next 14): this folder + `.claude/skills/mw-website` are the current docs | Dinesh |

## 10. How to work on this repo

The short list. **All the rules and the mistake log are in [`PLAYBOOK.md`](PLAYBOOK.md).**

1. **Spec first** (skill `write-spec`: who uses it, the one thing they must do, must-haves, what's left
   out, how we know it works), **UI review once it renders** (skill `ui-review`: phone, tablet, desktop),
   **then the device audit** (skill `mw-device-audit`). Every build, none replaces another. Staff pages
   also use `dashboard-layout`.
2. **Device audit before every push**, staging included: 13 devices, Chrome and Safari (WebKit; every
   iPhone browser is WebKit). Use `.claude/skills/mw-device-audit` on a **private production build in
   its own folder**, never a dev server. Then `row-check.mjs` and `header-check.mjs`.
3. **Cards in one row are the same height**; taps ≥ 44 px; text ≥ 12 px; no scaling text inside SVGs.
4. **The inventory decides places.** No hand lists of cities, no name-matching gates.
5. **150+ words of the page's own content**; related rows always show 3 cards.
6. **No notice bars or SAMPLE tags** on the site.
7. Never point `next/image` at an API route (Amplify's resizer 404s); use the loader in `photo.ts`.
8. A new image host goes in `next.config.ts` **and** the proxy allowlist in `src/app/api/mockup/photo/route.ts`.
9. **Spacing first**: align whole blocks (heading + text together), no stray gaps, no columns starting at
   different heights. Check desktop and phone screenshots before showing layout work.
10. **One template per level** (country, city, area, site): a new place matches the Kuala Lumpur pages
    section for section. Change the shared template, never one place's page.
11. Push with `git fetch` first and `git push origin HEAD:<branch>`; check what you push.

**First time? Follow [`SETUP.md`](SETUP.md)**: code, audit tool, the three Claude plugins, access.

With Claude Code: open the repo and Claude picks up `CLAUDE.md` and the skills in `.claude/skills/`
(`mw-website` for the codebase, `mw-device-audit` for audits). Ask it to read this file first.

## 11. Who to ask

| Topic | Person |
|---|---|
| Amplify, builds, env vars, EventBridge, S3 | Lokman |
| Repo owner, reviews, Sanity schema deploys | Prince |
| Inventory API, keys, data fixes | Sandeep (onboarding team for site data) |
| Market leads, sales follow-up | Deewakshi (SEA and Philippines), others in `people.ts` |
| Business sign-off | Mehul, Safwaan |
| History of decisions, Release 2 | Rif |
