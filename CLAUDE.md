# movingwalls.com website

Read before any change:

0. New computer? `docs/handover/SETUP.md`, step by step.
1. `docs/handover/HANDOVER.md`: what is live, how the inventory location pages, proposals, mock-ups,
   lead form and staff dashboard work, how to add a country, settings, open items.
2. `.claude/skills/mw-website/SKILL.md`: the Sanity → page pattern and the rest of the codebase.
3. `.claude/skills/mw-device-audit/SKILL.md` and `LEARNINGS.md`: run the device audit before every push.

Rules:

- This repo is public. Never commit keys, tokens, passwords, prices or personal data. Inventory
  snapshots (`.inventory*`) and `.proposals-dev` stay git-ignored.
- Every build: write a short spec first, review the UI once it renders (phone, tablet, desktop), then
  run the device audit (13 devices, Chrome + Safari) on a private production build. None replaces another.
- Server settings reach the site only if `amplify.yml` echoes them into `.env.production`; never echo
  `INVENTORY_API_KEY`.
- Run `npx next lint --dir src` before pushing. Push `staging` first, then `preview-prd`, then `main`.
