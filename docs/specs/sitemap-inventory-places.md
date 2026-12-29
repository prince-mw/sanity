# Inventory places in the sitemap

29 Dec 2026, for Rif. Branch `claude/sitemap-inventory`, from `main`.

**Problem.** `sitemap.xml` lists only the country and city pages that exist in Sanity. Most city pages and every
area page are made from the inventory, so Google is never told about them: India has 198 city pages and the
sitemap names 11.

**Who uses it.** Search engines. The one thing: every city and area page we want ranked is listed once, and
every address listed works.

**Must have**
- Every inventory city page and area page is listed, taken from `sitesFor()` and `areasFor()`, the same functions the
  pages use to decide whether they exist. No hand list: a new country appears by itself.
- Everything listed today stays, with its own "last changed" date. No address twice (Sanity's entry wins).
- Never listed: a page marked noindex (sample or staging data, or `noIndex` on its Sanity document), an address with
  a redirect set in Sanity, and an "area" named like its city (that address redirects to the city).
- One country failing to load never empties the sitemap: it is skipped, logged, and the rest is listed.
- No "last changed" date on inventory places: the pull date is not the date a page changed, and a date that is always
  "today" teaches Google to ignore all of them.

**Left out**
- Single-site (billboard) pages: see the count below. Rif decides.
- Any page's look, text, robots setting or address. `robots.txt` stays as it is.

**How we know it works.** `node scripts/sitemap-check.mjs http://localhost:<port>` on a production build: every
location address answers 200 without a redirect, is allowed in search and names itself as canonical; no duplicates;
nothing from today's live sitemap is missing.

**Result on a private production build** (29 Dec 2026; the staging API's data shown as live, so live counts will
differ a little)

| | Today's live sitemap | This build |
|---|---|---|
| All addresses | 732 | 1,649 |
| India | 12 | 277 (209 cities, 67 areas) |
| Vietnam | 5 | 313 (65, 247) |
| Indonesia | 6 | 127 (48, 78) |
| Malaysia | 6 | 76 (19, 56) |
| Thailand | 2 | 63 (27, 35) |
| Singapore | 6 | 60 (6 with the venue pages, 53) |
| Philippines | 9 | 47 (31, 15) |

All 1,108 location addresses answer 200, allowed in search, canonical to themselves. None of today's addresses is
missing. The sitemap takes 1 to 3 seconds to build when CloudFront has no copy.

**Single-site pages: recommendation is not now.** movingwalls.com shows 29,522 sites (`/mockup`, 29 Dec 2026), so
they would fit Google's 50,000 a file today, but the inventory is already past half of that. They would also make the
file about 6 MB, around the size where Amplify stops answering a request, so they need one file per country. More
important, 29,500 short, similar pages would drown the 1,600 that matter while Google is still finding those. Google
can already reach the site pages through the city and area pages. Look at Search Console about four weeks after this
is live: if most city and area pages are indexed, add site pages as separate files, one country first.
