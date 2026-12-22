# movingwalls.com website

Read before any change:

0. New computer? `docs/handover/SETUP.md`, step by step.
1. `docs/handover/HANDOVER.md`: what is live, how the inventory location pages, proposals, mock-ups,
   lead form and staff dashboard work, how to add a country, settings, open items.
2. `docs/handover/PLAYBOOK.md`: every design, content, inventory and process rule, and the mistake log.
   Follow it on every build. A fix isn't finished until its playbook row is in the same commit.
3. `.claude/skills/mw-website/SKILL.md`: the Sanity → page pattern and the rest of the codebase.
4. `.claude/skills/mw-device-audit/SKILL.md` and `LEARNINGS.md`: run the device audit before every push.

Rules:

- This repo is public. Never commit keys, tokens, passwords, prices or personal data. Inventory
  snapshots (`.inventory*`) and `.proposals-dev` stay git-ignored.
- Every build uses these three skills, in this order, without being asked. None replaces another:
  1. `product-management:write-spec` before building: a short spec.
  2. `ui-design-review:ui-review` as soon as it renders (phone, tablet, desktop), then fix what it finds.
  3. `mw-device-audit` before the push: 13 devices, Chrome + Safari, on a private production build.
  Staff dashboard pages also use `dashboard-design:dashboard-layout` before building. Only text or data
  fixes that change no layout or behaviour can skip 1 and 2. If a skill is missing, stop and tell the
  person to install its plugin (`docs/handover/SETUP.md`, step 4); don't skip the step.
- Spacing comes first: align whole blocks (heading + text together), no stray gaps, no columns starting at
  different heights. Look at desktop and phone screenshots yourself before showing any layout work.
- The rules in `docs/handover/PLAYBOOK.md` apply to every page.
- Server settings reach the site only if `amplify.yml` echoes them into `.env.production`; never echo
  `INVENTORY_API_KEY`.
- Run `npx next lint --dir src` before pushing. Push `staging` first, then `preview-prd`, then `main`.
