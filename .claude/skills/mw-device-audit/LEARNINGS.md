# Audit findings log

Every audit run that finds something adds a row. Before building a page, read
this file and the "Before you audit" checklist at the bottom, so the same
mistake isn't found twice. Cause types:

- **my-design**: a design/build decision Claude made (fix: Claude's process)
- **third-party**: a library's default that breaks our rules (fix: override once, globally)
- **legacy**: older site code from before the rules (fix: site-wide rollout)
- **rule**: the guideline itself may be too strict (fix: ask Rif)
- **environment**: the test setup, not the page (fix: the audit set-up)

| Date | Page | Device | Finding | Cause | Lesson / fix |
|---|---|---|---|---|---|
| 4 Nov | /locations/malaysia | phones | Graphics revealed seconds after scrolling in, blank gaps | my-design | Reveals start within 0.3s; stagger only inside one graphic |
| 4 Nov | /locations/malaysia | tablet 768 | Graphic squeezed into half the screen | my-design | Graphic beside text only from xl; stack below |
| 4 Nov | /locations/malaysia | all | Header hydration mismatch | legacy | Read page-set state after mount |
| 4 Nov | /locations/malaysia | iPhone | Maps blank (0 of 1,239 dots) | my-design | Safari: in-view trigger on the outer svg, shapes via variants. Audit only ran Chrome's engine → added safari.mjs |
| 4 Nov | /locations/malaysia | iPhone | KL map label 30px, covering pins; pin 7 cut off | my-design | Text inside SVG scales with the drawing; names go outside the map, crop computed from pins (graphics kit) |
| 4 Nov | all | phones | Cookie banner buttons < 44px | legacy | `.mw-tap` |
| 4 Nov | /kuala-lumpur | all | Map 0px tall | third-party | MapLibre CSS beats Tailwind `absolute`; size with inline style |
| 4 Nov | /kuala-lumpur | phones | Map hidden in List view (agreed: map above cards) | my-design | Check the build against what was agreed with Rif before auditing |
| 4 Nov | /kuala-lumpur | phones | Map credits covering pins | third-party | Collapse to (i) on narrow maps |
| 4 Nov | /kuala-lumpur | touch | Zoom buttons 29px | third-party | Global CSS: MapLibre controls 44px on touch |
| 4 Nov | /kuala-lumpur | touch | "View all of Malaysia" link 24px tall | legacy | `.mw-tap` |
| 4 Nov | /kuala-lumpur | touch | Zoom buttons still 29px after the fix | third-party | MapLibre CSS loads after ours with equal specificity: double the class (`.maplibregl-map .maplibregl-ctrl-group button`). Re-audit after every "fix" |
| 4 Nov | /kuala-lumpur | tablet 768 | Map credit links 14px tall | third-party | Touch screens start the credits as the 44px (i) button |
| 4 Nov | /kuala-lumpur | tablet 768 | Photo-card text spilling off the top (fixed-height cards, 3 narrow columns) | legacy | Cards with text never get a fixed height: `min-h-*`, content in flow; 3-column grids are 2 columns until lg |
| 4 Nov | inventory pages | all | Private build returned 404 for area/site pages | environment | Inventory pages need `INVENTORY_PREVIEW=1` at build time outside staging |
| 4 Nov | all | desktop | 1600px page too close to the screen edges at 100% zoom | rule | Widths judged with the browser zoomed out. Container back to 1280px; check zoom is 100% before judging widths |
| 4 Nov | /kuala-lumpur | all | 404/500, "Cannot find module maplibre-gl" | environment | Two sessions' dev servers shared one `.next` folder. Audit a private production build in its own folder (`git worktree` + `next build` + `next start`) |
| 11 Nov | site page, /proposals | all | Spec/fact labels at 11px | my-design | Smallest text is `text-xs` (12px); never `text-[11px]` |
| 11 Nov | site page | touch | 1×1px file input flagged as a tap target | rule | A `.sr-only` input inside a `<label>` is exempt: the label is the control (audit.mjs) |
| 11 Nov | all | all | Connection refused mid-run | environment | A `next start` launched from a backgrounded shell died with it; run the audit server through `.claude/launch.json` (preview_start) so it stays up |
| 11 Nov | country/city/area guides | all | Calendar month letters 11px (`text-[11px]`) | my-design | Same rule as above, missed in review: grep for `text-[1` before every audit |
| 11 Nov | area, site FAQs | all | "text-overlap" between FAQ answers | environment | Answers in a closed `<details>` keep a box but aren't on screen; audit.mjs now treats them as invisible |
| 11 Nov | site page | phones | Two inline links in one sentence flagged as overlapping (one wrapped) | my-design | Links that act as navigation are buttons with `.mw-tap`, not inline text |
| 11 Nov | all template pages | tablet 768 | Related rows showed 2 cards then 1 alone (sheet review, no metric caught it) | my-design | Rows of three are `md:grid-cols-3`, never `sm:grid-cols-2 lg:grid-cols-3`; grids sized to their item count |
| 11 Nov | site page | iPhone | Hero figure cut off ("1920 px × 9…") by `truncate` | my-design | Figures wrap; never `truncate` a value the reader needs |
| 11 Nov | country page | phone, tablet | City card photos grey in screenshots | environment | Lazy images still loading when the frame was taken; check `naturalWidth` before calling it a bug |
| 11 Nov | 4 pages | 4 of 104 runs | React hydration error #418, not reproducible in 10 single-browser loads | environment (suspected) | Appeared only under 4-lane load; re-check on the re-run before chasing it |
| 12 Nov | 3 pages | 3 of 104 runs (re-run) | #418 again, different pages/devices; 0 hits in 24 dev-server loads | legacy (suspected) | Moves between pages and devices, so a site-wide component, not a template. Open item: catch it with a dev build under 4-lane load |
| 12 Nov | all pages with a map | touch | Map credit button showed four (i) icons | my-design | Enlarging a MapLibre button to 44px tiles its background icon: add `background-repeat: no-repeat; background-position: center` |
| 12 Nov | audit build | - | `next build` worker crashed (0xC0000409) with ~2 GB free and 3 dev servers running | environment | In the private worktree only, set `experimental: { cpus: 1, staticGenerationMaxConcurrency: 1, webpackBuildWorker: false, workerThreads: false }` in next.config.ts (never commit it) |
| 12 Nov | audit run | phones | HTTP 504 from `/_next/image`, 5-minute crashes, screenshot timeouts | environment | Machine overload; re-run the failing devices with `--parallel 2` before treating them as bugs (all 30 passed) |
| 13 Nov | site page (API data) | all | Mock-up said the site photo could not load: photo proxy 403 on test-cdn.movingwalls.com | my-design | A new image host goes in next.config remotePatterns AND the mock-up proxy allowlist (`api/mockup/photo`) |
| 13 Nov | site page (API data) | phones | Hero title cut off, photo 600px tall: 6 API photos made the thumbnail row wider than the screen | my-design | Rows of fixed-width items wrap (`flex-wrap`) and grid columns get `min-w-0`; audit with real API data, not just the sample (sample had 1 photo) |
| 13 Nov | site page (API data) | all | Size tile showed "l": the API's `size` is a class code | my-design | Read sizes from panels (metres); never show a raw API code |
| 13 Nov | /kuala-lumpur (API data, ~2,000 sites) | desktop-1920 (+iPhone 15 crash >5 min, run 1) | #418 in 4 of 4 audit runs on the production build; 0 with sample data, 0 in dev, 0 in plain puppeteer loads | legacy (suspected, triggered by a heavy page) | Open: page is 2.9 MB with real data; slim the site list or filter server-side, then re-check before real data reaches staging |
| 13 Nov | private build, KL (first batch) | 8 Chrome devices | ChunkLoadError / navigation timeout on the first 4-lane batch after `next start` | environment | Warm every audited page with curl first; re-run the batch before chasing it (re-run: 8/8 pass) |
| 13 Nov | stg /kuala-lumpur | tablet-768 | "Failed to fetch RSC payload" for 5 area links once | environment | Link prefetch under load on Amplify; 2 re-runs passed and the RSC URLs return 200 |

| 19 Nov | /kuala-lumpur (no data file, as on staging) | all | No site list: the built-in sample was all held by the display bar (sample has no map-point check) | my-design | Audit the build the way staging builds it (no `.inventory/`); the sample skips the display bar |
| 19 Nov | /malaysia | phone-390, desktop-1366, iphone-se (stg) | #418 once, image 504/408 once | environment | Passed on re-run; same pattern as 11–13 Nov |
| 7 Dec | Penang, George Town, site page, Terengganu (private build) | all | Connection refused mid-run, three times, no error in the Next log | environment | Again a `next start` from a backgrounded shell or Start-Process; only preview_start with a launch.json entry stayed up. Use it from the first run |
| 7 Dec | /penang/george-town | desktop-1366 | #418 once in 39 runs; 0 in 4 re-runs | legacy (suspected) | Same pattern as 11–19 Nov |
## Before you audit (from the log above)

1. Does the build match what Rif agreed? Re-read his answers, tick each one.
2. Any third-party widget (map, embed, form, carousel)? Check its buttons are 44px on touch, its text 12px+, and that its CSS doesn't override ours.
3. Any SVG graphic? No text inside it that scales with the drawing; in-view triggers on the outer svg only.
4. Audit a production build in its own folder, never a dev server another session can touch.
5. Run both engines: `audit.mjs` (Chrome) and `safari.mjs` (iPhone).
6. `grep -rn "text-\[1[01]px\]"` in the changed folders: anything under 12px fails every device.
7. Every row of cards: does it stay full at 768px? Three-card rows are `md:grid-cols-3`; a row with fewer items gets fewer columns.
| 8 Dec | /indonesia/jakarta | 6 of 13 | line-too-long ~102 chars: a lone last guide card spans the row (fillRows) | my-design | Card text gets `max-w-prose`; any full-width card needs a text width cap |
| 8 Dec | PH site page | 3 iPhones | graphic-too-tall: mock-up photo capped at 72vh, a portrait photo went over 3/4 of the screen | my-design | Cap 64vh |
| 8 Dec | 4 pages | whole re-run | 'did not load' / 129 s loads: TaskStop killed npx but left `next start` running on the port, so the new server failed (EADDRINUSE) and the audit hit the old server with its .next deleted | environment | After stopping a server, check the port is free (netstat) before starting the next one; stop the leftover node by PID after checking its command line |
| 8 Dec | 4 pages | 13 of 52 at --parallel 4 | load 100-180 s with Sanity ECONNRESET; 0 at --parallel 2 | environment | Heavy inventory pages: re-run at --parallel 2 before chasing timeouts |
| 8 Dec | /jakarta, /singapore/singapore | 1 device each | #418 again; both passed on re-run | legacy (suspected) | Same pattern as 11 Nov-7 Dec |
| 22 Dec | /locations/india/kerala (state page) | tablet, desktop | row-check: "Cities in Kerala" 9 cards in 4 (or 2) columns left one card alone | my-design | A grid whose count comes from the data picks its columns from the count (3 when that leaves no lone card) |
| 22 Dec | /locations/india/kerala, /locations/india | all touch devices | Header search/menu buttons, footer links and cookie-banner buttons under 44px; the same 39-42 on stg's current pages | legacy | Site-wide header/footer, not the page under test: compare one device on stg before blaming the change. Open item for a site-wide fix |
| 22 Dec | /locations/india/kerala | phone-390, 1 more of 26 | #418 twice | legacy (suspected) | Same pattern as 11 Nov-8 Dec |
| 23 Dec | /proposals/new | phones, tablets, iPhones, iPad, desktop | Shortlist tick box 20x20px; "Cities marked on request" note ~109-121 characters a line; cookie buttons 28px tall | legacy | Identical on stg's current form; the shortlist-city fix changed no layout |
| 23 Dec | /locations/india/mumbai | iphone-se, iphone-15, iphone-15-pro-max (Safari) | "took over 5 minutes" on the private build, twice in a row | environment | stg passes on Safari iPhone 15 (same 1.9 MB page, same load time); the laptop resizes hundreds of site photos itself. Re-check the big India city pages on stg after each push |
| 9 Dec 2026 | Consistency check failed locally on cities the map addresses should have fixed | The local snapshot had no mapParts for sites outside the `--points` list | Run `node scripts/inventory-addresses.mjs <country> --places` before the check; staging's pull attaches them itself |
| 9 Dec 2026 | A city-naming fix quietly renamed other cities (Bắc Ninh lost its accents, Davao City became Davao, Vĩnh Long folded into a ward) | Rule changes in mapCities reach every country | Diff the full city/area list before and after (all countries), not only the check result |
| 30 Dec | 13 secondary pages + homepage (ja/es/ko) | touch | Header/footer/cookie tap targets 40-42px | legacy | Same as 22 Dec; not the change under test |
| 30 Dec | /blog, /case-studies, /press-news | phones | Previous/Next pagination past the screen edge (worse in English on live) | legacy | Open item: pagination needs a phone layout |
| 30 Dec | /ebooks, /about, /locations | phones | eBook titles overlapping descriptions; tall hero graphics | legacy | Identical on live English; open item |
| 30 Dec | / (ja, ko) | all | Homepage illustration text 5-11px, product-orbit labels overlapping | legacy | `text-[10px]` etc. in animations on main; not touched by this change |
| 30 Dec | all | iPhones | "took over 5 minutes" | environment | Same on live; Safari audits of heavy pages need stg |
| 30 Dec | whole run | all | Laptop shut down mid-audit; private build server lost | environment | Audit has no resume: re-run only the pages left (`--pages`), keep earlier report folders |
| 30 Dec | ja/zh/ko headings | phones | Headings broke mid-word, single characters alone on a line (found in UI review, not by the audit) | my-design | CJK headings: `word-break:auto-phrase` (ja/zh) / `keep-all` (ko) + `text-wrap:balance` in globals.css; Safari has no auto-phrase so ja can still split there |
