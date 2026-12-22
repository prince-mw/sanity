---
name: mw-device-audit
description: Audit movingwalls.com pages on phone, tablet and desktop separately, on a private build, before pushing anything (staging included). Use whenever a website change is about to be pushed, when asked to audit/check/QA a page or the site on devices, or when a page "doesn't render well" on a phone or tablet.
---

# Device audit (movingwalls.com)

Rif's rule (4 Nov 2026): **audit each device type on its own, on output only you can see, fix what's wrong, and only then push** — the same way the Studio video workflow renders privately and audits before anything is published. This applies to pushes to `staging` (stg.movingwalls.com) as well as `main`.

## Steps

0. **Read `LEARNINGS.md` first** and go through its "Before you audit" checklist. After every run, add a row per finding with its cause type (my-design / third-party / legacy / rule / environment), and tell Rif the counts by cause.

1. **Private build, in its own folder.** Commit locally (don't push), then `git worktree add ../mw-audit-build <commit>`, link `node_modules` (PowerShell `New-Item -ItemType Junction`), `npx next build`, `npx next start -p 3300`. Never audit a dev server: other Claude sessions often run in this same folder and share its `.next`, which breaks pages mid-audit (4 Nov: every 404/500 in a run came from that).
2. **Run the audit** from the repo root (in Git Bash keep `MSYS_NO_PATHCONV=1`, or `/locations/...` gets rewritten into a Windows path):
   ```bash
   MSYS_NO_PATHCONV=1 node .claude/skills/mw-device-audit/audit.mjs --base http://localhost:3300 --pages /locations/malaysia --out <scratchpad>/audit-N
   ```
   `--pages` takes a comma list. `--devices` takes groups (`phone`, `tablet`, `desktop`) or device names (`iphone-15,ipad-air`), and `--engines chrome` or `safari` narrows a re-run while fixing. No match = exit 2, never an empty report.
   **Speed:** 4 devices run at once (`--parallel 4`), each lane in its own browser: headless Chrome only fully runs one tab at a time, so tabs sharing one browser froze animations (false `graphic-waiting`) and hung on screenshots (4 Nov). A device over 5 minutes is recorded as `crash` and its lane restarts. Results are saved after every device, and each line prints its time per stage (load, scroll waits, screenshots, pin taps).
   **Two engines, 13 devices** (Rif's rule: every check runs in both). Every iPhone browser, Chrome included, is Apple's WebKit, so Chrome alone misses iPhone bugs.
   - chrome: phone 360/390/430 (touch, Android UA), tablet 768/1024 (touch, iPad UA), desktop 1366/1536/1920
   - safari (real WebKit via Playwright): iphone-se 375, iphone-15 393, iphone-15-pro-max 430, ipad-air 820, mac-safari-1440
   One-time setup if missing: `npm i` in this folder, then `npx playwright install webkit`. Most time is the 1s wait after each scroll (a real check: graphics must show within 1s) and Safari screenshots (~0.7s each). 2 pages × 13 devices ≈ 6.5 min; always run it in the background (`run_in_background`), never under a `timeout`.
3. **Read the report** (`report.md`). Every check below blocks a push:
   - `sideways-scroll`, `off-screen` (content outside the screen that nothing clips)
   - `text-too-small` (< 12px, SVG text measured at its rendered size)
   - `text-overlap`, `text-cut-off`
   - `tap-target` (< 44px on touch; links inside running text are exempt)
   - `graphic-waiting` (a figure still mostly invisible 1s after it's on screen — reveal delays tuned for desktop leave blank gaps on phones)
   - `line-too-long` (> ~95 characters per line), `edges-misaligned` (desktop)
   - `graphic-too-tall` (one picture taller than 3/4 of a phone screen)
   - `console-error` (page errors incl. hydration mismatches; HTTP errors from our site or Sanity)
   - Inside graphics (maps, charts), judged on what is painted. Each one is checked at every scroll step **and after picking every pin/district in turn** (any svg child with `cursor: pointer`), because graphics that cycle a label show a different one each time:
     - `graphic-blank`: under half the shapes painted (the iPhone bug)
     - `graphic-clash`: a label or pin on top of another marker's label or pin
     - `graphic-cut-off`: a label or pin past the edge of its graphic
     - `graphic-text-size`: text inside a graphic over 22px on a phone (it grows with the drawing)
   Warnings (not blocking): HTTP errors from outside trackers, which often refuse test browsers.
3b. **Interactive maps (MapLibre canvas) only.** The audit's Safari devices cover all SVG graphics. For pages with an inventory map, also run:
   ```bash
   node .claude/skills/mw-device-audit/safari.mjs http://localhost:3200/locations/malaysia <scratchpad>/safari-N
   ```
   It emulates an iPhone 15 Pro Max, screenshots each screen and counts how many shapes in every map/figure are actually painted. Interactive maps (MapLibre canvas) are screenshotted on their own (`map__N.png`) and fail when they come out blank — read those images too. Exit 1 (blocks the push) when a figure shows under half its shapes, or on a page error / HTTP error from our site. Rename the frames to `<page>__iphone__NN.jpg` and run `contact.mjs` on the folder to get its sheet. One-time setup if missing: `npm i` here, then `npx playwright install webkit`.
3b2. **Header and rows (30 Nov 2026; the audit passes these faults).** `node header-check.mjs <base> [path]`: the header at 13 widths in 7 languages. `node row-check.mjs <base> <paths>`: uneven card rows, clipped buttons, sideways scroll. Both must pass before a push.
3c. **Quick checks for one page** (all from this folder, dev server on :3200; pass page paths with `MSYS_NO_PATHCONV=1` in Git Bash):
   - `node console-check.mjs <url>`: fresh headless load, scrolls through, prints console errors and failed requests (a third-party tracker 400 is normal).
   - `node sectionshot.mjs <url> <outDir> <width> <css-selector>...`: screenshots named sections after their reveal animations ran.
   - `node hovertest.mjs <url>`: hovers the site cards on a map page and fails if any hover scrolls the page.
4. **Look at every screen.** Build contact sheets and Read each one — the measurements can't judge design (a graphic squeezed into half a tablet passed every number):
   ```bash
   node .claude/skills/mw-device-audit/contact.mjs <scratchpad>/audit-N
   ```
   Read `sheet__<page>__<device>.jpg` for all 13 devices; zoom into single frames (`<page>__<device>__NN.jpg`) for anything doubtful.
5. **Fix, re-run, re-read** until all 13 devices pass (plus `safari.mjs` for map pages) and the sheets look right.
6. **Lint, then push.** `npx next lint --dir src` must show no `Error:` lines — `next build` on Amplify runs lint and a single error fails the deploy without any sign on staging. Then push to `staging` (`git fetch`, `git push origin HEAD:staging`). After Amplify deploys (~4–5 min), run the audit (and `safari.mjs` for map pages) once more against `https://stg.movingwalls.com` — the live build is what people see.
7. **Report** to whoever asked: link, pass per device, what was found and fixed, anything left (e.g. CMS copy issues for Dinesh). Show results only after they pass.

## Helpers

- `hydration.mjs <url>` prints the full hydration-mismatch diff on a phone (the audit only keeps a summary).
- Audit output goes to the scratchpad or `.audit/` (git-excluded) — never commit it.

## Lessons so far

- Reveal animations: an element revealed by its own `whileInView` should start within ~0.3s. Long staggered delays only make sense inside one graphic that's fully on screen together.
- A graphic beside text needs room: stack below `lg`; put a map and its list side by side only from `xl`.
- Touch controls: use the `.mw-tap` utility (44px tap area on coarse pointers only).
- Header "Get Started" mismatch: page-set state read during hydration → read it only after mount.
- **iPhone (4 Nov 2026):** Safari never reports when a shape *inside* an SVG scrolls into view, so `whileInView` on `motion.g`/`motion.path`/`motion.circle` leaves it invisible forever (the Klang Valley map showed 0 of 1,239 dots on Rif's iPhone while Chrome on Windows/Android was fine). Put `initial="hidden" whileInView="show"` on the outer `motion.svg` (or an HTML wrapper) and give the shapes `variants={{ hidden, show }}` with their delays inside `show.transition`.
- Cookie banner buttons need `.mw-tap` too — the banner shows on a first visit, so it's in every phone audit.
- **Inventory maps (4 Nov 2026):** all inventory maps use `src/components/inventory/BrandMap.tsx` — MapLibre + OpenFreeMap (free, no key), recoloured to the brand palette, pins from props so filters drive them. MapLibre's own CSS sets `.maplibregl-map { position: relative }`, which beats Tailwind's `absolute` and collapses the map to 0px tall: size the map box with an inline style. Narrow maps start with the credits collapsed to the (i) button so they don't cover pins. Never go back to the OpenStreetMap iframe embed (one pin max, no brand colours).
- **Graphics that scale (4 Nov 2026):** text and pins drawn *inside* an SVG grow with its zoom. The KL map's hand-picked phone crop blew the place name up until it covered pins 3, 4 and 5, and cut pin 7 off. Rules, built into the motion kit (`src/components/motion/kit/`): numbers only on a map, the name in a caption *under* the map; pins sized in screen pixels (`useSvgScale`) and pushed apart automatically (`spreadPins`); the map framed by code around its pins (`fitBox`), never a hand-picked viewBox.
