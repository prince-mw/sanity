# Proposal form starts on the shortlisted city

**Problem.** A visitor adds a Mumbai site with "Add to proposal", taps "Build proposal" in the bottom
bar, and the form opens on India · Bengaluru. The right-hand box says "None yet", so the site they
picked seems lost. It happens whenever the shortlist's country is the one the form already opens on
(the visitor's own country, or a country-page link). Found by Dg on stg, 23 Dec 2026.

**Cause.** `BriefForm.tsx` used the shortlist only to switch country; when the country already
matched it stopped, and the city stayed on the country's first city.

**Must have**
- Bottom bar (no link): the form opens on the shortlist's country and every shortlisted city in it.
- Country-page link (`?country=` only): the country stays; its shortlisted cities are picked.
- City-page link (`?country=&city=`): the link still wins (Mehul, 18 Dec: the brief matches where
  you are building from).
- No shortlist: unchanged.

**Out of scope.** Layout, copy, the shortlist bar, proposal building itself.

**How we know.** Browser test on a local build: Mumbai site shortlisted by clicking, form opened
from the bottom bar (India and Malaysia visitor), from `?country=india` and from
`?country=india&city=bengaluru`. Old code: Bengaluru + "None yet"; fixed: Mumbai + the site listed,
and the Bengaluru link still opens on Bengaluru.
