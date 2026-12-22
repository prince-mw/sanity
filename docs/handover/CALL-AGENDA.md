# Website handover call: agenda

**When:** 22 Dec 2026, 2:30–3:30 pm MYT (Google Meet, "Website Handover")
**Who:** Rif (handing over), Dinesh (new owner), Lokman (Amplify, from the start), Mehul and Safwaan (optional)
**Read first:** [`HANDOVER.md`](HANDOVER.md) in this folder

| Time | Topic | Lead | Outcome |
|---|---|---|---|
| 2:30 | **What went live on 21 Dec, and who owns what from today** | Rif | Dinesh owns the website code; Rif keeps Release 2 (CRM follow-up) until it ships, then hands it over too |
| 2:35 | **Tour of the live site:** a country page → city → area → site page; a proposal; a mock-up; the lead form | Rif | Dinesh has seen every new page type on movingwalls.com |
| 2:45 | **How the pages are made:** Inventory API → daily snapshot in the build → pages. Place plans, guides, map files. What is in Sanity and what is in code | Rif | Dinesh knows where to change what |
| 2:55 | **Adding a country** (walk through the checklist in HANDOVER.md §4), and the first job: rebuilding the language pages (ms, vi, id, th) on the SEA template | Rif, Dinesh | Dinesh agrees the first job and the order of countries |
| 3:05 | **Amplify:** branches (staging, preview-prd, main), build settings, the env vars and the `amplify.yml` rule, the build time limit, the hourly reminder schedule | Lokman | Dinesh knows how a change reaches the site and what to ask Lokman for |
| 3:15 | **Staff dashboard and leads:** sign-in, enquiries, follow-up statuses, Cliq posts, Zoho CRM. What Release 2 adds and when | Rif | Clear line between Release 2 (Rif) and Release 3 (Dinesh) |
| 3:20 | **Working with Claude Code on this repo:** the project skills, the playbook, the device audit, the rules (spec → UI review → device audit) | Rif | Dinesh's Claude starts from the same rules |
| 3:25 | **Open items and next dates** (HANDOVER.md §9) | All | Owner and date on each open item |

## Before the call (Rif)

- [ ] Send Dinesh the Cliq note with the links
- [ ] Make sure Dinesh can open: GitHub `prince-mw/sanity`, Sanity Studio, the staff dashboard (his email is on the staff list)

## Decisions to take on the call

1. Order of the next countries, and who asks Sandeep's team to switch them on in the Inventory API.
2. Language pages: rebuild ms, vi, id, th on the SEA template, AI-translated (no translation team).
3. Who reviews Dinesh's pushes to `main` from now on (Prince? Mehul?).
4. Release 3 (site-wide forms): Dinesh's timeline.
