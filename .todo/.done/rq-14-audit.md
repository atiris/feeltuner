# rq-14 - Audit of the 2026-12-18 request: every ID against the running app

Depends on: rq-01-frame-header-menu.md, rq-02-settings-polish.md, rq-03-slider-headers.md,
rq-04-emotion-motion-add.md, rq-05-misty-bead-menu.md, rq-06-body-page.md,
rq-07-profiles-mode-guest-add.md, rq-08-my-profile.md, rq-09-colour-mixer.md,
rq-10-records-one-design.md, rq-11-people-groups.md, rq-12-finder-filter.md,
rq-13-encrypt-at-rest.md

Ledger: `.todo/intake-requests-20261218.md` (verbatim request + IDs C01-C40).

### Step 1 - Walk the ledger
- [x] Read the ledger and the `## Done` of every rq plan in `.todo/.done/`. For each ID,
      check it in the app (Playwright MCP sk, 390x844, and 1440x900 where layout matters;
      dark where colour matters) against the owner's verbatim words, not the plan's wording.
- [x] Tick each ID that holds. A small miss on a touched topic: fix now. A larger one: a new
      `rq-15-<topic>.md` plan queued next, the ID annotated with it. An ID a plan left out on
      purpose: keep its reason on the ledger line.
- [x] Move the ledger to `.todo/.done/` with `## Done - <date>` (ticked, fixed now, moved to
      new plans) once every ID is ticked or points to a queued plan.

## Finish
`npm test`, `npm run e2e`, commit.

## Done - 2026-12-18
Ledger walked: all 40 IDs hold (see .todo/.done/intake-requests-20261218.md). No fixes, no new plans.
