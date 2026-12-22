# Spec: Kerala as a state page on the India inventory template

**Owner:** Dinesh · **Date:** 22 Dec 2026 · **Goes to:** `staging` only, until Dinesh says otherwise

## Problem

On the India page, Kerala is the only card with no "billboards" count, and `/locations/india/kerala` lists
no sites. The India inventory is grouped by city, so Kerala's sites all went to its city pages (Kochi,
Thrissur, Thiruvananthapuram, Kozhikode and smaller ones). Kerala is a state, so it got nothing.

Google Search Console, 22 Sep–20 Dec 2026: the Kerala page had 9 clicks and 197 impressions at an average
position of 20, on state searches the city pages can't rank for ("ooh advertising kerala", "largest ooh
company in kerala", "out of home advertising in kerala"). So the page stays; deleting it or redirecting it
to Kochi would lose those searches.

## Who it is for, and what they must be able to do

A brand or agency planning outdoor advertising in Kerala:

1. See how many sites Moving Walls has in Kerala, from the India page.
2. On the Kerala page, browse every Kerala site (map and list) and open a city.
3. Build a proposal or send an enquiry, as on any city page.

## Goals

- The Kerala card shows a real site count, like every other card on the India page.
- The Kerala page lists every site in its cities and links to each Kerala city page.
- The Kerala page keeps its current title, description, text and FAQs, so it keeps its rankings.

## Must have

- [ ] **Which sites are Kerala's:** a city is in Kerala when most of its sites' map points are in Kerala
      (the state each point resolved to in `src/data/map-places-india.json`). Kerala's sites = every site
      in those cities. No hand list of cities: the inventory decides (playbook rule).
- [ ] **India page card:** Kerala's card shows that count ("NNN billboards") and is sorted by it, like the
      others. It keeps its own photo and description from Sanity.
- [ ] **Kerala page:** after the hero, the same site finder as a city page (every Kerala site, map and
      list), then a "Cities in Kerala" row of cards linking to `/locations/india/<city>`, each with its
      site count.
- [ ] **Text kept:** the Kerala page's Sanity text, FAQs, title and description stay. The auto-written
      city guide must not replace them. Site links stay `/locations/india/<city>/<site>`.
- [ ] Kerala's city pages (Kochi etc.) and every other India page are unchanged. The other six countries
      are unchanged.
- [ ] Only states listed in `STATE_PAGES` (today only `india/kerala`) get this. Malaysia's state plan is
      untouched.

## Left out

- Other Indian states (no live state pages today). Adding one later = one entry in `STATE_PAGES`.
- Area pages under Kerala (`/locations/india/kerala/<area>`): the cities already have their areas.
- Changing Kerala's written text or SEO fields.
- `preview-prd` and `main`.

## How we know it works

- On a private production build: the India page's Kerala card shows a count equal to the sum of the
  Kerala city cards; the Kerala page lists that many sites and links every Kerala city; its title, H1 and
  FAQs match the live page.
- Lint, types and the India checks pass.
- UI review (phone, tablet, desktop), then the 13-device audit, before the staging push. If Dinesh and Rif
  agree to skip the audit for staging, as with India, it runs before `main`.
- After launch: the Kerala page's impressions and position in Search Console hold or improve, and the
  page gets clicks through to the Kerala city pages.

## Open questions

- None blocking. Rif may want to review the state rule before `main`.
