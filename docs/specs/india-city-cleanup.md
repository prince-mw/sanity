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
   (CITY_DISTRICTS), a site with no district joins the nearest place by its map point (any size, within JOIN_KM), else
   the city its address names; with neither it is held back (off the website), never shown under the state's name.
   It never takes its lower stored levels ("Bindki"), and never goes by the city list alone (Delhi is a whole state).
2. **One spelling per city.** India's place names: Mysore → Mysuru, Sabarkantha → Sabar Kantha (names only).
   Rif's review (29 Dec): Belgaum → Belagavi and Karnataka's Bijapur → Vijayapura, by map point on the CITY_DISTRICTS
   list (Chhattisgarh's Bijapur keeps its name).
   District names match without accents: production's "Bijāpur" (Babaleshwar) is Vijayapura too.
3. **Listed cities stay apart.** Two cities CITY_DISTRICTS lists (whole states included) never merge by distance.
   Ghaziabad is listed. Everything else merges as before, so wrongly named groups inside a city still join it.
4. **No areas from below the district.** A district city's areas come from its city guide's places, never from the
   address level below the district: production named Noida's areas "Bindki" and "Etmadpur" (pages /noida/bindki,
   /noida/etmadpur, /ghaziabad/etmadpur). Staging's cities and areas are the same either way.
5. **Placeholder names hidden.** "Untitled" as a word in a site name makes it a test record (TEST_NAME).

### What happened on the way (28 Dec)

The first version (fd32fae5) fell back to the stored level 3 and to the nearest listed city, and merged only on 80%
overlap. On production that put Noida's 590 sites under "Bindki", West Delhi's under Gurugram and Salt Lake's under
"Paschim Medinipur". Staging's stored levels are clean, so the staging comparison could not show it. Fixed in e9d2de52;
normalize.check.ts now has a case for each.

## Checks

- `normalize.check.ts`, `places.check.ts` (malaysia and sample, unchanged), plus a before/after city-list diff on staging data
  for India and the five map-rule countries.
- On preview-prd after the push: city list compared with staging again; the four state pages and `/mysore` and
  `/sabarkantha` 404; `/ghaziabad`, `/mysuru` and `/sabar-kantha` load; total sites close to 17,324 (minus held sites).
- Device audit (13 devices) on the private build before the push; lint.

## Open questions

- Inventory team: correct the city field on the listed records (list sent by Dinesh).
