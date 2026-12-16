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
- [ ] Run it per the `scenario-run` skill (done: scenario written and committed, P01-P03
      run, findings F01-F07 below; open: P04 three peers with the relay, P05 keyboard,
      axe, reduced motion, themes, 360x740) with the Playwright MCP at 390x844 (desktop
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

Run log: fixture `.playwright-mcp/gen-1500.mjs` seed 6006 (1500 entries 2024-12-02..2026-12-01,
5 notes of 2000 chars, 3 events); drivers `.playwright-mcp/s6-*.js` (run with
`browser_run_code_unsafe` `filename`; globals do not survive between calls, reach a context
by `page.context().browser().contexts()[i]`); desktop CPU, no throttle. Relay for P04:
`PORT=8795 DB_PATH=<scratch>/relay6.db node --env-file-if-exists=.env src/main.ts` in
`../feeltuner-server`.

- [ ] F01 P1 - City with 1500 entries: every week step on the time slider is a ~390 ms
      long task (first one 1665 ms), "Play" runs 390 ms tasks back to back, opening
      Patterns ~10 tasks of 400 ms. Where: P01 A02, `City.svelte` / `src/domain/districts.ts`
      or the city layout recomputed over the whole history per week. Expected: < 100 ms.
- [ ] F02 P2 - Journal renders all 1500 rows at once: opening it is a 235 ms long task.
      Where: P01 A02, `Journal.svelte`. Expected: paged or windowed, < 100 ms.
- [ ] F03 P2 - Home open and a quick-log save each cost a 170-180 ms long task with 1500
      entries (on a fast desktop). Where: P01 A02, home (`Home.svelte`/rewards/drops) and
      the save path. Expected: < 100 ms. Quick log itself 2.2 s, 5 taps (ok).
- [ ] F04 P1 - A double tap on a quick-log tile saves the feeling twice (two "Worry"
      entries a few ms apart). Where: P02 A06, `QuickLog.svelte` tile tap. Expected: one
      entry per gesture (ignore a second tap on the same tile while the first save runs /
      within the reward moment). Double taps on Done/Skip, Save and Save feeling were fine.
- [ ] F05 P3 - The entry note is silently cut at 1000 characters (`maxlength`, no counter),
      while import keeps notes of 2000 and the intimate diary allows 2000. Where: P02 A07,
      `EntrySheet.svelte`, `EventSheet.svelte`. Expected: one limit for notes everywhere
      (import caps too) and a visible counter near the limit.
- [ ] F06 P3 - In guest mode the journal mixes "08:01 AM" (entries) and "08:01" (key event
      row) in English. Where: P02, `Journal.svelte` event row time format. Expected: one
      time format per language.
- [ ] F07 P3 - What-now asks the model twice per open (12 prompts for 7 opens): the support
      input changes once the history loads, the first ask runs on with an empty history and
      is never aborted. Where: P03, `WhatNow.svelte` effect around `suggestSupport`.
      Expected: ask once the input is complete, abort a superseded ask.

Checked fine (step 1 so far): A01 import 1500 (+3 events) and re-import doubles nothing;
A03 a 2000-char note wraps, no overflow; A04 a left tune leaves no entry and restarts at
question 1, a reload right after a quick-log tap leaves exactly one entry; A05 sheets are
modal (dock and drop hold blocked while open, back closes the sheet), guest sees only demo
data and nothing of it lands in the owner's journal, wrong PIN told plainly; A08/A09
unknown ids, >3 ids, prose, exception and a hanging reply all fall back to the rules
(shown at once, the hang ends at 8 s), a panic state never uses the model, notes never
reach the prompt, off means no more prompts, no console error.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
