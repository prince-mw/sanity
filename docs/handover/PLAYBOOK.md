# Website playbook

Every rule Rif set for movingwalls.com, and every mistake we already paid for. **Read it before any
website work, and keep it current:** the moment a mistake is found, add a row to section 6; when Rif or
the reviewer decides something, add it to the section it belongs to.

This repo is public. Never write keys, passwords, prices, client names, people's details, unfixed security
problems or counts of bad inventory data here. Tell the person instead.

- What is live, settings and open items: [`HANDOVER.md`](HANDOVER.md)
- New computer: [`SETUP.md`](SETUP.md)
- Audit findings per device: `.claude/skills/mw-device-audit/LEARNINGS.md`

## 1. Every build, in this order

| When | Skill | It answers |
|---|---|---|
| Before building | `product-management:write-spec`, short: who uses it, the one thing they must be able to do, must-haves, what is left out, how we know it works | Is this the right thing? |
| Before building a staff page | also `dashboard-design:dashboard-layout` | Can staff read it at a glance? |
| When it first renders, before saying it looks fine | `ui-design-review:ui-review` on phone, tablet and desktop; fix with `ui-polish`, then look again | Is it easy to use, and does it look right? |
| Before the push | `mw-device-audit`: `audit.mjs`, `safari.mjs` for map pages, `row-check.mjs`, `header-check.mjs`, and look at the sheets | Does it work on every device? |

None replaces another. A spec and a review miss clipped buttons and iPhone-only bugs; the audit passes a
screen nobody can use. Only a text or data fix that changes no layout or behaviour can skip the first two.

**Checklist**

1. Read this file and `LEARNINGS.md`.
2. Re-read what was agreed and tick each answer against the build.
3. Screenshot from someone? Confirm 100% browser zoom, device and browser before changing any size.
4. Third-party widget? Check 44 px taps, 12 px text, CSS order and font first.
5. Private production build in its own folder, then Chrome and Safari on all 13 devices.
6. Audit again after every fix. A fix isn't done until the audit says so.
7. `npx next lint --dir src` shows no `Error:`. TypeScript doesn't catch lint errors, and one fails the
   build while the site silently keeps the old version.
8. Inventory pages: the `src/lib/inventory/*.check.ts` files (with `npx tsx`) and
   `npm run inventory:check -- <country>` pass.
9. `git fetch`, look at what you push, push `HEAD:staging`. Then `preview-prd`, then `main` after the
   reviewer's OK.
10. Check the deployed site too.
11. Add new mistakes to section 6.

**Working on location pages:** one level at a time, country → city → area → site, reviewed before the next.
Quick checks in between; the full device audit once at the end, always before the push.

## 2. Design rules

- **Spacing first.** Align whole blocks (heading and text together). No stray gaps, no two columns starting
  at different heights, no heading floating away from its paragraph.
- **Cards in one row are the same height**, site-wide: `h-full` on the wrapper, `flex h-full flex-col` on
  the card, `mt-auto` on the footer.
- **No uneven rows.** Text boxes use `fillRows(n)`, photo cards `photoCols(n)`. Related rows always show 3
  cards. Only a filtered site list may end on a short row.
- Cards with text never get a fixed height: `min-h-*`. Three-column grids are two columns until `lg`.
- Taps at least 44 px (`.mw-tap`), text at least 12 px, lines under about 95 characters.
- Graphic beside text only when there is room: stack below `lg`; a map with its list side by side from `xl`.
- Never long text beside a short panel, or the reverse: long content becomes a card grid under a short intro.
- **No text that scales inside an SVG.** Numbers on the map, names outside it. Crop from the data, never by hand.
- Reveals start within 0.3 s of scrolling in; stagger only inside one graphic.
- **No notice bars and no SAMPLE tags.** Test data keeps noindex instead.
- The header never wraps, in all 7 languages, at every width: run `header-check.mjs` when it or its labels change.
- Buttons in a card share a row when both labels fit and stack when they don't. Icons never shrink.
- Japanese, Chinese and Korean headings break at word boundaries and never leave one character alone on a line
  (`globals.css` `:lang()` rule). Check translated headings at 375px in all three.

## 3. Content and SEO rules

- **150+ words of the page's own content.** Menus, footer, related links and CTAs don't count.
- **Each topic once per page.** No repeated cities, formats or case studies.
- **Say only what is true:** counts and names from the inventory, or common public knowledge. No invented
  figures, reach numbers or client claims.
- Site links are `/locations/{country}/{city}/{site}`: no area, unique, at most 70 characters, ending in the
  site's code. Old links redirect.
- Site titles are unique and at most 70 characters: short name, format, place. Headings use the short name;
  the full name shows once under the H1. Measure length and duplicates together after any title change.
- English place names on English pages (Penang, Melaka, Johor Bahru).
- Existing URLs keep their rankings. Before replacing a page's text, export the search phrases it ranks for
  and check that the new text still covers them.
- Landmark photos: free licences only (CC0, CC BY, CC BY-SA), with author, licence and source shown. Look at
  every photo: a search for Labuan returned Labuan Bajo.
- Sanity copy changes are drafts until someone publishes them.
- Translations are made with AI; there is no translation team.

## 4. Inventory location pages

**The inventory decides.** Countries, cities, states and areas come from the Inventory API, never from a hand
list or name matching. Written content attaches to a place when it matches and never hides inventory. If a
level is missing, a site falls back to the level above.

**One template per level.** The Kuala Lumpur city, area and site pages are the approved model. Every other
place matches them section for section. Fix the template, never one place's page: every new country gets it.

**What shows**

- Active and public sites only. Test records are hidden: `TEST_NAME` in `normalize.ts` and
  `src/data/test-records.ts`.
- **No photo, no page**, indoor or outdoor. A video or an empty link isn't a photo.
- **Two of three must agree on where a site is:** stored state, map point, address (`placementOf()`). Point
  confirmed: shown with a pin. Point wrong but the other two agree: shown without a pin or a page of its own.
  Otherwise: held for onboarding.
- **Never on a page:** media owner names and prices. `toPublicSite()` drops both.
- Never show a raw API code. Size comes from the panel's metres, resolution from its pixels; impossible sizes
  are hidden.
- A pin in a reservoir, catchment, forest or nature reserve hides the site until the pin is fixed.

**Cleaning up site names**

The API's names are typed by media owners. The website tidies them for visitors; the API and the staff pages
keep the original. The rules are in `displayName()`, `siteTitle()` and `siteSlug()` in `normalize.ts`.

- **English only:** a name written as local-language directions becomes a short English name
  (`scripts/inventory-names.mjs`). Road names, place names, KM markers and direction of travel stay.
- **Tidied everywhere:** quotes and repeats ("X - X") removed, ALL CAPS to normal case, a place name cut off at
  the end dropped, a device number replaced by what the screen is ("Hat Yai Digital Signage").
- **A name that is only a code** becomes the kind of site and its area ("Digital Screen in Bang Na").
- **Media owners' own codes** are removed per country (`OWNER_CODE_COUNTRIES`, only Vietnam today; India has its own rule, `indiaCodesOut()`), because the
  same pattern can be a real name elsewhere.
- **Every new country, India included:** read a large sample of its real names before launch, list the bad
  patterns, add a rule for each with a test in `normalize.check.ts`, then compare names before and after.
- **Fix the rule, never one name in code.** A single wrong name is corrected by staff on `/staff/inventory`,
  and a staff correction always wins.

**Places**

- Malaysia has an approved place plan in `src/data/place-names.ts`. Every other country uses one rule:
  `mapCities` in `normalize.ts`, based on map points. No per-country switches.
- After any change to naming or grouping, compare the full city and area list before and after.
- The guide on a place without a written one is generated from its own sites (`generatedGuide.ts`).

**Page sections**

- "High Visibility Billboards", the old media types and the old photo gallery don't show on a place with
  inventory: the site list and the guide replace them.
- One case-study row: the page's hand-picked stories first, then the automatic ones. E-books go in the
  reading row.
- Lists show numbered pages of 24 cards. The map shows every pin. Cards stay slim, and Details loads the full
  record.

**Data flow**

- Pages read a snapshot pulled during the build, never a live API call per page. Fresh data = a new build.
- The key is build-only and has full access, delete included: never in `.env.production`, the browser, a log,
  chat, email or a commit.
- Staging data must never pass as live.
- Addresses missing from the API come from OpenStreetMap, looked up by hand within its usage policy, saved,
  and credited "© OpenStreetMap contributors". Never look them up in the build.
- Google Street View is cancelled. Its terms forbid copying or storing the images. Never use AI to invent or
  "improve" a photo of a media owner's site.

**Staff corrections** (`/staff/inventory`)

- Per field, not per site: fields nobody corrected keep updating.
- A correction retires itself once the API has the same value. If the API changes to something else, it goes
  back to the review queue.
- A staff correction wins over every automatic rule.

## 5. Mock-up, proposals and leads

- Proposals show **no price per site**. The only money shown is one indicative investment range for the whole plan.
- **One mock-up editor with every feature for everyone.** The only limit is the gate: one site per person,
  more by building a proposal and getting it approved. Add no other limits.
- The ad always sits on the site's own photo, on the screen. If the screen isn't marked, ask for its corners.
- Website tools and their staff pages stay on the website, behind the staff login.
- Typing a company email address never opens staff pages. Only the emailed link does.
- Redirects use `redirectTo()`, links that leave the site `siteOrigin(req)`, and any `back` value `safePath()`,
  all in `src/lib/siteAddress.ts`.
- Pop-ups sit above the cookie banner.
- On an inventory country's pages every contact button opens our own form with that country chosen. None may link to
  `/contact`: the general form there loses the country, so Google Ads can't count the lead.

**Lead to deal (Rif's rule, 18 Dec 2026; built in Release 2).** It is automatic; no click is needed.

- Every proposal and every mock-up becomes a deal: both already show intent.
- An enquiry becomes a deal straight away when its message shows intent to advertise. Claude reads the message on
  the server. No clear intent, or Claude can't be reached: it stays a lead, and the market lead can still mark it "Deal".
- Pipeline: AdTech for anything about buying ads or airtime; MediaTech for media owners who want to list their
  inventory on our platform. Stage: Qualification. Owner: the market lead.
- The Zoho forms on the other pages follow the same rule: the server checks Zoho regularly for new leads from them,
  until Release 3 replaces those forms.
- Don't replace this with a manual step. A change to the rule needs Rif's yes.

**Never promise a reply time** to a visitor (Rif, 22 Dec 2026): not in a form, a thank-you message or an email, in any
language. Say the team "will be in touch soon". The one-working-day limit is internal, for the overdue reminder.

**How automatic deals work in the code (built 22 Dec 2026; off until `AUTO_DEALS_SINCE` is set).**
- `src/lib/staff/deals.ts` makes the deal, `src/lib/staff/intent.ts` reads the message. What the message says beats
  the interest picked on the form when choosing AdTech or MediaTech.
- An automatic deal stays "New" on the dashboard until someone replies, so the reminder still works.
- One open deal per person: a new request joins it. A deal the team made by hand is used, never doubled.
- The hourly reminder call also reads new leads from the Zoho forms on other pages, each once. That call runs
  Mon-Fri only, so it looks back 4 days. Never shorten that below a weekend.
- That call reads every page of website leads (up to 10,000) and skips leads with no message. The team's bulk imports
  carry the same lead source as real enquiries ("Website / Webform"), so never read only "the newest N", and never
  count website leads by that source alone.
- Any new route that touches a proposal or mock-up calls `tellCrm(...)`, and awaits it.

**Email addresses on forms.** Every form checks the address (`src/lib/emailCheck.ts`): throwaway domains and domains
that receive no mail are refused, and when the check itself fails the visitor is let through. New forms must use it.

**Replies from the dashboard.** "Reply" opens a draft written by Claude from the request; a person always checks and
sends it. Drafts never state prices, availability or a time. Off until `LEAD_MAIL_FROM` is set (until then the draft
opens in the person's own email app). Copies go to `LEAD_MAIL_CC` and the market lead, who also gets the answers.

## 5b. Class points page (`/staff/class`)

For the company AI classes (Rif, 23 Dec 2026). The rules live in `src/lib/class/points.ts`; check them with
`npx -y tsx src/lib/class/points.check.ts` after any change.

- Ask a question 5, answer one 5, right or wrong, no limit. Showcase 50 / 30 / 20 for everyone in the group.
- Vote: first choice counts 2, second 1, never your own group. Ties: more first choices, then a shared place.
- Recognition only, no prizes. Hosts are not ranked. The hosts' addresses are in `src/lib/class/store.ts`.
- **Nobody sees a result while voting is open, and no email address or other person's vote is ever sent to the
  browser.** Host actions are checked in the API route, not only hidden on the page.
- movingwalls.com and the test sites share one dataset: the page keeps `live` and `test` scores apart by the
  address it was opened on. Only test scores can be cleared.
- One Sanity document per person, so 30 people voting at once can't overwrite each other. Never move votes into
  one shared document.
- It has no tab in the sales dashboard, because colleagues outside sales use it.

## 6. Mistake log

Add a row the moment a mistake is found, even a small one. **A fix isn't finished until its row is here, in the
same commit as the fix**, including when someone else found the cause or the fix was outside the code.

**Design and code**

| Mistake | Rule from now on |
|---|---|
| Maps blank on iPhone: `whileInView` on SVG children never fires in Safari | Trigger only on the outer `motion.svg`; children use `variants` |
| Graphics stayed invisible: variants didn't reach mixed SVG and HTML children | Each element gets its own `initial` and `animate` from `useReveal()` |
| Map 0 px tall, zoom buttons too small: MapLibre's CSS loads after ours | Size third-party boxes with inline styles; double the class to override |
| Hovering a card scrolled the page to the map | `focusAfterOpen: false` on MapLibre popups; `hovertest.mjs` checks it |
| "Unique key" warnings from `key` plus a spread on motion elements | Write the props out on keyed motion elements; give a `key` to elements passed into a list |
| Photos wider than a phone on sites with six photos | Rows of fixed-width items `flex-wrap`; grid columns `min-w-0`; audit with real data |
| Site photos blank on staging, fine locally | Never point `next/image` at an API route: Amplify can't resize it. Use the loader in `photo.ts` |
| Mock-up refused a new photo host | A new image host goes in `next.config.ts` **and** the allowlist in `src/app/api/mockup/photo/route.ts` |
| Edit links and sign-in redirected to `localhost` on staging | On Amplify the app sees itself as localhost: use `siteAddress.ts`, and test with a foreign Host header |
| A form button named `action` broke the page's script | Never name a control `action`, `submit`, `method` or `name` |
| City page several MB, hydration error on wide screens | Send slim cards, page the list, load details on demand |
| Every title looked wrong after `sites.map(siteTitle)` | Call helpers with optional arguments as `x => f(x)` |
| The ad stood over people instead of on the screen, and was called fine | Working isn't the same as right: UI review before showing it |
| Districts listed as cities; the same place twice under two spellings | Places come from the shared rules in `normalize.ts`; `places.check.ts` must pass |

**Builds, data and leads** (launch, December 2026)

| Mistake | Rule from now on |
|---|---|
| Adding Vietnam failed the staging build. We blamed the time limit; the log said the build was 257 MB, over Amplify's 220 MiB cap, which can't be raised | Read the build log before guessing. The server carries the inventory gzipped only (`inventory-pack.mjs`), never the raw `.inventory` folder; big videos stay out of `public/` |
| A new country's first build spent most of its time looking up map points (Malaysia: 36 min once, 80 min another time) | Commit `src/data/map-places-<slug>.json` before the country joins the build (`HANDOVER.md` §4, step 3) |
| The first visit to a fresh server took 18 seconds: it was unpacking a big country | Each country's public sites are worked out in the build (`inventory-prebuild.ts`). After adding a big country, time the first visit to `/mockup` and `/proposals/new` |
| India's API levels are state and district with no city: Bengaluru came out as "Karnataka" and Mumbai as two cities | For such a country, list which districts are a city in `CITY_DISTRICTS` (`place-names.ts`), then read the whole city list before going on |
| India's country page drew 216 city cards | Above 72 cities, the page shows the 24 biggest and every city with its own Sanity page as cards, and links the rest (`inventoryPlaces.ts`) |
| Generated city and area pages in India said Chinese New Year and Hari Raya are the busiest seasons | A new country needs its own `SEASON_TEXT` (`generatedGuide.ts`). Read one generated page of every level, not only the written ones |
| A 20 ft screen in India was shown as "20m × 20m": the owner typed feet into the metres field | Compare a new country's sizes with its photos. A size that can't be trusted is not shown (`plausibleSize()`), and the source is corrected by the inventory team |
| India's Kerala card had no site count and its page no sites: India is grouped by city, so a live state page got nothing | A live state page goes in `STATE_PAGES` (`place-names.ts`): it shows its cities' sites (by map point), counts them on its card, links each city and keeps its own Sanity text. Never delete or redirect a state page that ranks for "<service> in <state>" searches (Kerala, 22 Dec 2026) |
| A Mumbai site added to a proposal opened the form on Bengaluru with "None yet": the form only used the shortlist when its country differed from the one it opened on | The shortlist picks the form's cities whenever no link chose the city, even when the country already matches; a link from a city page still wins. Test with a shortlist from a city that is not the country's first, opened from the bottom bar and from the country page (23 Dec 2026) |
| A big city's card said "sites across Nuh" because of one stray site | A card names only areas with enough sites for a page (`AREA_MIN_SITES`) |
| A private rebuild still showed the old sizes after the rule changed: `inventory-prebuild.ts` read its own earlier list | It now deletes the old list first. Look at the final build itself, not only at the check |
| The API renamed its "public" field and every site vanished from staging | A pull with no public site fails and keeps the last good one. If counts jump, check the API's fields first |
| A setting was added in Amplify but the site never got it | Echo it in `amplify.yml` too. An unset one arrives as an empty string, so use `\|\|` for defaults, never `??` |
| The new pages replaced the team's pages in countries without inventory | New templates run only when `inventoryCountry(slug)` is true. Compare other countries' pages with live before a release |
| Language pages were counted as extra countries, and still opened the old form | A slug plus a two-letter code is the same market. Check the language pages whenever a country's pages, form or lists change |
| The new form didn't send the conversions Google Ads counts | When a form is replaced, send the same conversion events and keep the click id (`gclid`) from the landing page |
| Release 2 was specced with a manual "Deal" click although the rule was already "intent becomes a deal automatically" | Before writing a spec, read the rules already given for that feature (this playbook, notes, earlier messages) and copy them in. Disagree openly, and never write your own preference as the decision |
| A returning customer's second request was lost, or made a lead with no email | Email and phone are unique in Zoho CRM. Test every form twice with the same person: the request goes on top of the existing lead |
| Sending a mock-up wiped the lead's earlier notes | Never overwrite a CRM description: `addNoteToLead()` puts the new note on top |
| Proposal links and approvals never showed on the CRM lead: the fields didn't exist in Zoho and were dropped without an error | When code writes a new CRM field, create it in Zoho first, then open a real lead and see the value there |
| A proposal approval reached the CRM 19 seconds late: the server answered first, and Amplify can pause it before the save is done | In an API route, `await` every save (CRM, Sanity, Cliq) before answering, and catch its error so the visitor is never blocked |
| The page promised an email that nothing sends | Every promise on a page is tested for real before launch |
| The cookie banner covered the send button on a first visit | Test every pop-up as a first-time visitor, with the banner showing |
| Cliq posts showed `@Name` as plain text, so nobody was notified | Tag people as `{@work email}`, and check that a real person got the notification |
| The overdue reminder depended on a schedule outside the repo that nobody had confirmed | A job someone else runs isn't done until it has run once by itself and we saw the result |

**Testing**

| Mistake | Rule from now on |
|---|---|
| Audit ran only Chrome's engine | Chrome **and** Safari, every time |
| Two dev servers shared one `.next`: false 404s and 500s | Audit a private production build in its own folder, never a dev server |
| Private build returned 404 on area and site pages | Build it with `INVENTORY_PREVIEW=1` |
| An old server held the port, so the audit tested an old build | Check the port first; stop your own servers when done, and only yours |
| Build failed with `.next` locked | Stop the dev server in that folder before building |
| An empty report looked like a pass | An empty report is a failure: check the device count |
| Runs cut off by a time limit, reported as done | Run in the background; report only when every device finished |
| Tabs in one browser froze and gave false failures | One browser per lane (already built in) |
| Timeouts on a busy computer | Use `--parallel 2` and run again. Never push on them, never ignore them |
| Watchers said "ready" from an old log, or looked for code that loads separately | Delete old logs; wait for a page to answer; look for something in the page's HTML |
| Chased console errors that were already fixed | Judge the console from a fresh load (`console-check.mjs`) |
| "The audit passed" after looking at only some of the screens | Measured and looked at are two results: report both |

**Process and git**

| Mistake | Rule from now on |
|---|---|
| Built something other than what was agreed | Re-read the answers before auditing |
| Changed the page width because of a screenshot at under 100% zoom | Ask about zoom first |
| Said a fix worked, or that a page was hidden from Google, without checking | Check the page itself before saying it |
| Slipped an extra behaviour change into an approved task | Explain every behaviour change and its cost before asking for a yes |
| Built on an outside service before reading its usage policy | Read the whole policy first |
| Wrote server instructions that would have failed | Test on a build packaged like the host before writing instructions for someone else |
| Counted test records as real sites | Spot-check samples behind every count |
| Pushed an old local `staging` | `git fetch` first, push `HEAD:staging`, check what you push |
| A script emptied a file: opened for writing before reading | Read every input first, write last |
| Git Bash made a broken `node_modules` link on Windows | Use PowerShell `New-Item -ItemType Junction` |
| A new file in `.claude/` was missing from a push | `.claude/` is git-ignored: add new files there with `git add -f`, then check they are on the branch |
| `staging` missed commits made straight on `main` | After any direct push to `main`, merge `main` into `staging` |
| A check that runs on a schedule looked back 48 hours, but the schedule stops at weekends, so Friday-night leads would have been missed (caught before release) | Look up when the schedule really runs, and look back further than its longest gap |
| An hourly check read only the newest 200 website leads; a bulk import with the same lead source could have hidden real enquiries (caught before release) | A list from another system needs every page, or a loud error when it stops. Test with an import far bigger than one page |
| City pages without a form in Sanity (182 of them) sent the main button to `/contact`, and area pages in every country said "Malaysia team"; both went live | When a shared page gets a new form or wording, scan every page that uses it, not just the approved sample. Never type a country name into a shared component |
| A tap the moment the main button responded opened the old Zoho or an empty pop-up, because the page names its country just after the button wakes up | A button that opens our form uses `OWN_FORM`, never a stored form address. Repeat a single failed click before calling it a fluke. `location-form.mjs` also taps at the earliest moment |
| The cookie banner floated over the main button of area pages on a first visit by phone | On phones the banner is one slim bar on the bottom edge, 57px or less in English at 390px wide. Check a page's first screen as a new visitor, banner showing, at 360, 390 and 430px |
| Japanese/Chinese/Korean headings on the translated pages split words on phones ("自動 / 化", "시 / 작됩니다"); the measurements passed, only reading the headings line by line caught it | Translated pages get a heading line check at 375px in ja, zh and ko; the CJK heading rule in `globals.css` covers every page |
