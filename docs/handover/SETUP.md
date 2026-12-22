# Set up your computer for this repo

About 30 minutes, once. Do the steps in order. Each one says how you know it worked.
If a step fails, paste the error into Claude Code and ask it to fix it.

## 1. Check the basics (5 min)

You need Git, Node.js 20 or newer, Google Chrome and Claude Code (the Claude desktop app has it in the
**Code** tab). In a terminal:

```bash
git --version
node --version
```

**Worked if:** both print a version, and Node says v20 or higher.

## 2. Get the code, on `staging` (5 min)

`staging` is where work starts, and where this guide, `CLAUDE.md` and the audit skill live. A fresh
copy opens on `main`, so always switch.

First time on this computer:

```bash
git clone https://github.com/prince-mw/sanity.git mw-website
cd mw-website
git checkout staging
npm install
```

Already have the repo? Commit your own changes first, then, inside its folder:

```bash
git fetch
git checkout staging
git pull
npm install
```

**Worked if:** the file `docs/handover/HANDOVER.md` is in the folder.

## 3. Install the audit tool (5 min)

From the repo folder:

```bash
cd .claude/skills/mw-device-audit
npm install
npx playwright install webkit
cd ../../..
```

**Worked if:** no red errors. It works on Windows and Mac. If Chrome isn't in its usual place, set
`CHROME_PATH` to where it is.

## 4. Install the Claude plugins (5 min)

From the plugin directory in Claude, install these three:

| Plugin | Skill we use | When |
|---|---|---|
| Product Management (by Anthropic) | `write-spec` | Before building anything |
| UI Design Review (by UXKIN) | `ui-review` | When the page first renders |
| Dashboard Design (by UXKIN) | `dashboard-layout` | Staff dashboard pages only |

The connectors they offer (Figma, Linear, UXKIN and so on) are optional: skip them.

Two more skills come with the repo, nothing to install: `mw-website` (how the code works) and
`mw-device-audit` (the 13-device check).

## 5. Check that Claude sees everything (5 min)

Open the repo folder in Claude Code, start a **new** session and paste:

> Read CLAUDE.md, docs/handover/HANDOVER.md and docs/handover/PLAYBOOK.md. List which of these skills you can see: mw-website,
> mw-device-audit, write-spec, ui-review, dashboard-layout. Then start the site locally and open
> /locations/malaysia.

**Worked if:** all five skills are listed and the page opens. It shows sample sites: that is normal
without an inventory key.

## 6. Check your access (5 min)

| Open this | If it doesn't work, ask |
|---|---|
| github.com/prince-mw/sanity (you can push) | Prince |
| Sanity Studio: movingwalls-cms.sanity.studio | Prince |
| movingwalls.com/staff/login (it emails you a link) | Rif |
| #Website Leads in Cliq | Rif |
| Amplify (builds and settings) | Lokman |

---

## Settings on your computer

You can start without a `.env.local`: the public Sanity settings are built in. Add one only when you
need it. The names are in `.env.example`; get values privately, never through this repo.

**Inventory key:** needed only to pull real sites. Ask Sandeep for your own and don't share it: a key
can edit and delete inventory.

## Your normal working order

1. Start from `staging`: `git checkout staging`, then `git pull`.
2. Ask Claude for a short spec (`write-spec`).
3. Build it, then ask for a `ui-review` on phone, tablet and desktop.
4. Ask for the device audit (`mw-device-audit`) on a private production build.
5. Run `npx next lint --dir src`. A lint error makes the build fail, and the old version stays live.
6. Push to `staging`, check stg.movingwalls.com, then `preview-prd`.
7. Push to `main` only after the reviewer's OK. **`main` is the live site and nothing blocks a push.**

This repo is public: never commit keys, prices or personal data.
