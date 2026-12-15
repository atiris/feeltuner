# 26 Scenario test 4/5 - A month, a new phone and offline use

Depends on: 25-scenario-3-family.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- 30 simulated days of irregular logging (gaps of several days, bursts), so the city
  districts move and stats over a long time make sense; pinned events, edits, undo.
- Install as PWA, go offline, keep logging, come back online; relay delivers queued
  snapshots to the partner afterwards.
- Encrypted export, wipe, import on a "new phone" (fresh browser context), merge
  with a few entries made there; everything incl. body marks and peers restored;
  wrong password rejected.
- Weak device: 4x CPU throttle and the static tier for one full day of use.
- The same check once against the live site https://feeltuner.com.

### Step 1 - Write and run the scenario [opus]
- [ ] Write `.scenarios/scenario-4-month.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [ ] Run it per the `scenario-run` skill with the Playwright MCP at 390x844 (desktop
      where the story says), but triage differs: every defect, gap or awkward moment
      goes into `## Findings` below (symptom, where, severity), nothing elsewhere.
- [ ] Fix right away what is trivial; commit the scenario and findings.

### Step 2 - Fix the findings
- [ ] Fix every open finding by root cause, highest severity first, plus the touched
      backlog entries; an e2e for each fixed critical path; tick the finding.

### Step 3 - Re-run and finish the fixes
- [ ] Re-run the whole scenario; fix what still fails or what the fixes broke; all
      findings ticked. Skip this step (tick it) if step 2 left none open and the
      re-run is green.

## Findings

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
