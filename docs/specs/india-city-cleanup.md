# India city clean-up before go-live

Rif, 28 Dec 2026, after the first production-data preview (preview-prd #30: 17,324 sites shown, 216 cities).

## Problem

Production inventory made pages that are wrong for a visitor and for search:

- **A state became a city.** "Maharashtra" (81 sites, all in Mumbai: Byculla, Parel, Worli), "Tamil Nadu" (5, Chennai),
  "Telangana" (5, Warangal), "Andaman and Nicobar" (1). These map points are not in `map-places-india.json`, and their
  lookup in the production build came back without a district. With no district, the state's name stood in as the city.
- **One city, two spellings across data sets.** Production says "Mysore" and "Sabarkantha"; staging, whose web addresses
  we planned around, says "Mysuru" and "Sabar Kantha".
- **Ghaziabad disappeared.** Its 191 staging sites are in production, but they sit on the Noida page. The shared
  "two spellings of one place" rule (mapCities step 2) joins a smaller place when its centre lies inside the bigger
  one's spread: production's Noida spread grew to 11.2 km, and Ghaziabad's centre is 10.7 km away (staging: 8.9 vs 12.3).
- **"Himmatnagar Untitled Advertising"** is not a real site name.

## Goals

1. No India page is named after a state or union territory unless it is a CMS state page (Kerala).
2. Each city has one page, at the staging address (`/mysuru`, `/sabar-kantha`).
3. Ghaziabad has its own page again, and Noida keeps only Noida's sites.
4. No placeholder name ("untitled") reaches the website, in any country.
5. Malaysia, Singapore, Indonesia, Thailand, the Philippines and Vietnam: no city changes (same city list and counts).

## Non-goals

- The other real towns that differ between staging and production: the inventory decides those (Rif).
- Correcting the records at the source: the list goes to the inventory team.
- Committing production map points to make builds faster (Lokman's tip): a later push.
- Mohali's airport screens now under Chandigarh: not raised; the airport is Chandigarh's.

## Requirements (P0)

1. **State never a city (normalize.ts, shared rules, no hand list of sites).** For a country grouped by district
   (CITY_DISTRICTS), a site with no district is placed by its map point: the nearest listed city within its radius;
   otherwise it joins the nearest city within JOIN_KM. A city named in its address also counts. If none is found, the site
   is held back (off the website), never shown under the state's name.
   - Given a Byculla site with only "Maharashtra", then it is on the Mumbai page.
   - Given a site with only a state and no city within reach, then no page shows it.
2. **One spelling per city.** India's place names: Mysore → Mysuru, Sabarkantha → Sabar Kantha (names only).
3. **Neighbouring cities stay apart.** The distance merge joins two places only when they really overlap: most (80%) of the
   smaller place's sites lie within the bigger place's spread, not just its centre. Same-name matches still merge.
   - Given production's Noida and Ghaziabad, then two pages.
   - Given the other five map-rule countries' staging data, then the city list is unchanged.
4. **Placeholder names hidden.** "Untitled" as a word in a site name makes it a test record (the existing TEST_NAME rule),
   with a check in normalize.check.ts.

## Checks

- `normalize.check.ts`, `places.check.ts` (malaysia and sample, unchanged), plus a before/after city-list diff on staging data
  for India and the five map-rule countries.
- On preview-prd after the push: city list compared with staging again; the four state pages and `/mysore` and
  `/sabarkantha` 404; `/ghaziabad`, `/mysuru` and `/sabar-kantha` load; total sites close to 17,324 (minus held sites).
- Device audit (13 devices) on the private build before the push; lint.

## Open questions

- Inventory team: correct the city field on the listed records (list sent by Dinesh).
