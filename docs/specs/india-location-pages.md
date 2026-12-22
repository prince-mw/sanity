# Spec: India on the inventory location template

**Owner:** Dinesh · **Date:** 22 Dec 2026 · **Goes to:** `staging` only, until Dinesh says otherwise

## Problem

`/locations/india` and its 11 city pages are on the old design. An advertiser can read about India but
can't see a single screen, build a proposal or try an ad on a site, as they can for the six SEA countries.

## Who it is for, and what they must be able to do

A brand or agency planning outdoor advertising in India. In this order on the page:

1. **Build a proposal** (main button)
2. **Send an enquiry** (the website's own form, to the India market lead)
3. **Browse the sites** (map and list)

## Must have

- [ ] Country, city, area and site pages on the shared SEA template. No India-only layout.
- [ ] Sites shown: digital, active, public, with a photo. No prices, no media owner names.
- [ ] Cities and areas come from the inventory, with the names people search for (Bengaluru, Delhi).
- [ ] The 12 live India URLs still answer 200, with their current title, description and FAQs.
- [ ] A written India market guide. Every search phrase on the 12 live pages is still covered.
- [ ] Hoardings are explained and offered **on enquiry**; no page says they are in the site list.
- [ ] Proposal form: budgets in rupees, and visitors in India start on India.
- [ ] Malaysia, Singapore, Indonesia, Thailand, Philippines and Vietnam are unchanged.

## Left out

- Hoardings and other classic sites in the lists: too many for one build. A later phase.
- Hindi or other language pages.
- `preview-prd` and `main`.

## How we know it works

- `inventory:check -- india`, `places.check.ts india` and the `*.check.ts` files pass.
- UI review on phone, tablet and desktop, then the 13-device audit in Chrome and Safari, all fixed.
- After launch: proposals and enquiries from India pages, and rankings of the 12 pages held.

## Open questions

| Question | Who | Blocks |
|---|---|---|
| Can the India team supply hoardings on enquiry in every city we name? | India market lead | `main` |
| Is the first India build within Amplify's time and size limits? | Lokman | `staging` |
| Production API key and India's production site count | Sandeep | `preview-prd` |
