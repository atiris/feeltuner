# 66 - Trajectory triggers: prevention scenarios

Spec: `.specify/wellbeing.md` (Scenario library: trajectory triggers), `.specify/emotion-model.md`
(Districts: weighted centre of 7 days, a move after 2+ days, `neighbors`).

Depends on: 65-scenario-research.md
Parallel: yes
Touches: `src/domain/districts.ts`, `src/domain/trajectory.ts`, `src/domain/trajectory.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/content/model.json`, `src/content/scenarios/`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `.research/scenarios.md`, `.specify/emotion-model.md`, `e2e/trajectory.spec.ts`
Touch notes: `src/domain/districts.ts` or new `src/domain/trajectory.ts` (+ test), `src/domain/support.ts` (+ test), `src/content/model.json` (district `worse` order), new `src/content/scenarios/prevent_*.json`, `src/ai/prompt.ts`, locales, `src/app/WhatNow.svelte`, `.specify/emotion-model.md`.

### Step 1 - Dwell and drift detection with prevention scenarios [opus]
- [ ] Districts get a `toward_worse` list per district (neighbours that are a worse
      step: harbor -> crossroads, bright -> crossroads, crossroads -> storm / lowlands,
      mirror -> lowlands, lowlands -> (none, dwell only), storm -> (none)); write the
      decided pairs into `emotion-model.md` Districts in one line.
- [ ] `trajectory(history, now)`: `dwell` = consecutive days in the current district
      (from the daily district series the city already computes), `drift` = the last
      move within 7 days went along `toward_worse`, or the 7-day weighted centre moved
      more than a third of the distance toward a worse neighbour without a recorded
      move yet. Pure, unit-tested with fictional histories.
- [ ] New signals in `SupportInput` (`dwellDays`, `driftToward`), new `intent` keys in
      the plan-64 schema; prevention scenarios "how not to end up there", one per worse
      district target (`prevent_storm`, `prevent_lowlands`, `prevent_crossroads`) and
      one for a long dwell in a hard district (`long_stay_storm`, `long_stay_lowlands`,
      14+ days, pointing gently to a doctor or counsellor like feeling down), with
      variants, sources from `.research/scenarios.md` or new research, fixtures.
- [ ] Reason code `trend` with a localized reason line ("You have been moving toward
      the storm quarter this week"); the model summary gets `dwell N days in <district>`
      and `drifting toward <district>`.
- [ ] Check: unit + fixture tests; e2e with a fixture history drifting harbor ->
      crossroads: what-now shows the prevention card with its reason; Playwright MCP
      390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow city`, `git diff --check`; move to
`.todo/.done/`.
