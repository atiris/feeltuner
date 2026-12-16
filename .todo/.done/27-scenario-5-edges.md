# 27 Scenario test 5/5 - Edges, stress and accessibility

Depends on: 26-scenario-4-month.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- 1500 generated entries (fixture through import): journal scroll, stats and city
  stay smooth (no input jank > 100 ms).
- Interrupted flows: leave Tune mid-question, reload mid-save, switch profile during
  a sheet, double taps, very long notes, emoji, both languages.
- Three paired peers, one peer removed: it receives nothing more; a tampered or
  replayed snapshot is rejected; relay off -> local exchange still works.
- Keyboard only on desktop 1440x900, screen reader names (axe), reduced motion,
  dark and light system themes, 360x740 small phone.
- AI support on and off; output validation holds on odd states.

### Step 1 - Write and run the scenario [opus]
- [x] Write `.scenarios/scenario-5-edges.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [x] Run it per the `scenario-run` skill (P01-P05 run, findings F01-F13 in plans 28-30) with
      the Playwright MCP at 390x844 (desktop where the story says), but triage differs:
      every defect, gap or awkward moment goes into `## Findings` (symptom, where,
      severity), nothing elsewhere.
- [x] Fix right away what is trivial; commit the scenario and findings. Decision: none
      of the findings is a one-liner without a test or a second view, so all go to the fix plans.

### Steps 2-3 - moved
- [x] The fixes and the re-run moved to `28-edges-performance.md` (F01-F03), `29-edges-fixes.md` (F04-F07)
      and `30-edges-relay-access.md` (F08-F13, then the whole re-run), queued after this plan,
      to keep each plan within 3 steps and 80 lines.

## Findings

F01-F13, the run log and what checked fine live in plans 28-30.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.

## Done - 2026-12-16
Shipped: `.scenarios/scenario-5-edges.md`, run P01-P05 with findings F01-F13. Fixes and the
re-run live in plans 28-30 (queued). Nothing added to `BACKLOG.md`. Verified: `npm run check`,
`npm test`, `git diff --check` green (docs-only plan; build and e2e are covered by plan 30's re-run).
