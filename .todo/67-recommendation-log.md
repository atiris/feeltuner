# 67 - Recommendation log and feedback

Spec: `.specify/wellbeing.md` (Recommendation log). Today "did it help?" taps sit on the
entry (`Entry.helped`, `usuallyHelps` in `whatnow.ts`). Critical: AI input changes -
review subagent on the prompt part.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `src/domain/reco-log.ts`, `src/domain/reco-log.test.ts`, `src/data/reco-log.ts`, `src/data/reco-log.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/whatnow.ts`, `src/domain/whatnow.test.ts`, `src/domain/entry.ts`, `src/domain/insights.ts`, `src/domain/insights.test.ts`, `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts`, `src/ai/suggest.test.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/data/peers.test.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, `src/app/Stats.svelte`, `.specify/ai-support.md`, `e2e/reco-log.spec.ts`
Touch notes: new `src/domain/reco-log.ts` (+ test), new `src/data/reco-log.ts` (+ test), `src/domain/support.ts` (+ test), `src/domain/whatnow.ts`, `src/domain/entry.ts` (`helped` removed), `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts` (+ test), `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, backup, locales, `.specify/ai-support.md`.

### Step 1 - The log, the outcome and the weighting [opus]
- [ ] `RecoEvent { id, profileId, time, scenarioId, variant, engine: 'rules' | 'model',
      reasons: ReasonCode[], taken: boolean, helped?: 'yes' | 'partly' | 'no',
      districtBefore: string | null, districtAfter?: string | null }`; local only,
      per profile, in backup, never shared. `taken` = the card was opened; "did it
      help?" moves from the entry to the event as three beads (yes / partly / no) at the
      end of the scenario and once more as a soft question on the next what-now within
      48 h if unanswered. `districtAfter` is filled automatically 3 days later from the
      district series. Alpha: bump the DB; `Entry.helped` and its readers go.
- [ ] Weighting in the rule engine: per scenario a score from its events (helped yes
      +2, partly +1, no -2, ignored 3 times in a row -1, a better district after +1),
      capped, decaying over 60 days; per variant the same, deciding which variant the
      rules list first. One table in `reco-log.ts`, unit-tested.
- [ ] Model input: per eligible scenario only `offered N, helped M` (never times,
      reasons or districts per event); the model chooses ids and a variant from the
      listed ones (validated, else the rules' choice); it never writes text. Plan 64
      left this part open: the prompt already lists `variants: ...` per scenario and
      `SupportResult.variants` is optional (absent = first listed); add `variants` to
      `RESULT_SCHEMA`, `parseModelResult` and `suggestSupport`.
      `ai-support.md` input list updated.
- [ ] Patterns: "What helped you" list (scenario, helped / offered) on the patterns page,
      3+ events.
- [ ] Review subagent on the prompt diff; fix confirmed findings.
- [ ] Check: unit tests (weights, decay, outcome fill, prompt contains only counts);
      e2e: open a scenario, answer "partly", reopen what-now: the order reflects it;
      Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow ai`, `git diff --check`; move to
`.todo/.done/`.
