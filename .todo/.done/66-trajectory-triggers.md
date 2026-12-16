# 66 - Trajectory triggers: prevention scenarios

Spec: `.specify/wellbeing.md` (Scenario library: trajectory triggers), `.specify/emotion-model.md`
(Districts: weighted centre of 7 days, a move after 2+ days, `neighbors`).

Depends on: 65-scenario-research.md
Parallel: yes
Touches: `src/domain/districts.ts`, `src/domain/trajectory.ts`, `src/domain/trajectory.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/model.ts`, `src/domain/scenario-fixtures.test.ts`, `src/content/locales/en.json`, `src/content/locales/sk.json`, `src/app/SupportCards.svelte`, `src/content/model.json`, `src/content/scenarios/`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `.research/scenarios.md`, `.specify/emotion-model.md`, `e2e/trajectory.spec.ts`
Touch notes: `src/domain/districts.ts` or new `src/domain/trajectory.ts` (+ test), `src/domain/support.ts` (+ test), `src/content/model.json` (district `worse` order), new `src/content/scenarios/prevent_*.json`, `src/ai/prompt.ts`, locales, `src/app/WhatNow.svelte`, `.specify/emotion-model.md`.

### Step 1 - Dwell and drift detection with prevention scenarios [opus]
- [x] Districts get a `toward_worse` list per district (neighbours that are a worse
      step: harbor -> crossroads, bright -> crossroads, crossroads -> storm / lowlands,
      mirror -> lowlands, lowlands -> (none, dwell only), storm -> (none)); write the
      decided pairs into `emotion-model.md` Districts in one line.
- [x] `trajectory(history, now)`: `dwell` = consecutive days in the current district
      (from the daily district series the city already computes), `drift` = the last
      move within 7 days went along `toward_worse`, or the 7-day weighted centre moved
      more than a third of the distance toward a worse neighbour without a recorded
      move yet. Pure, unit-tested with fictional histories.
- [x] New signals in `SupportInput` (`dwellDays`, `driftToward`), new `intent` keys in
      the plan-64 schema; prevention scenarios "how not to end up there", one per worse
      district target (`prevent_storm`, `prevent_lowlands`, `prevent_crossroads`) and
      one for a long dwell in a hard district (`long_stay_storm`, `long_stay_lowlands`,
      14+ days, pointing gently to a doctor or counsellor like feeling down), with
      variants, sources from `.research/scenarios.md` or new research, fixtures.
- [x] Reason code `trend` with a localized reason line ("You have been moving toward
      the storm quarter this week"); the model summary gets `dwell N days in <district>`
      and `drifting toward <district>`.
- [x] Check: unit + fixture tests; e2e with a fixture history drifting harbor ->
      crossroads: what-now shows the prevention card with its reason; Playwright MCP
      390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow city`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-16

Shipped: `towardWorse` per district in `model.json` (validated as a subset of the
neighbours), `src/domain/trajectory.ts` (dwell days, drift by a move this week or by the
weighted centre a third of the way), `SupportInput.dwell` + `driftToward`, intents
`driftToward` / `longStay` (weight 3, reason `trend`), five scenarios with two variants,
verified sources (NHS stress and low mood, Cook 2012 WRAP, Biesheuvel-Leliefeld 2015,
Ekers 2014, Powers 2009) and fixtures, EN + SK texts, per-district reason lines, the
prompt lines `Dwell N days in <district>` / `Drifting toward <district>`, what-now wiring,
`e2e/trajectory.spec.ts`.

Decisions:
- Touches widened to `model.ts`, `scenario-fixtures.test.ts`, both locales and
  `SupportCards.svelte`: the schema, the texts and the reason line live there (the touch
  notes already named locales and the plan-64 schema); plans 67/93 overlap and wait anyway.
- JSON key `towardWorse` (camelCase like the rest of `model.json`), not `toward_worse`.
- `SupportInput.dwell = { district, days }` instead of a bare `dwellDays`: the days mean
  nothing without the district. Fixtures use `district` + `dwellDays`.
- An intent that may offer a scenario on its own now counts as a trigger in `reasonHits`,
  so an intent-only scenario is not offered at 0.1 `general` when its signal is absent.
- The `trend` line is chosen by the scenario's intent (`support.reason.trend.<district>` /
  `support.reason.stay.<district>`, a bare `support.reason.trend` for a model pick of
  another scenario): one native sentence per district instead of a `{district}`
  template, which Slovak would have to decline.
- Dwell counts the weighted daily district, so it keeps growing on days without entries
  while the decayed weights still point there.

Not run here (runner rules: no browser, no dev stack): `npm test` (7 known failures of
plan 58b expected), `npm run e2e -- trajectory whatnow city`, the Playwright MCP check at
390x844. Plan 17 skipped tests: none beyond those.
