# 67 - Recommendation log and feedback

Spec: `.specify/wellbeing.md` (Recommendation log). Today "did it help?" taps sit on the
entry (`Entry.helped`, `usuallyHelps` in `whatnow.ts`). Critical: AI input changes -
review subagent on the prompt part.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `e2e/ai.spec.ts`, `src/domain/reco-log.ts`, `src/domain/reco-log.test.ts`, `src/data/reco-log.ts`, `src/data/reco-log.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/whatnow.ts`, `src/domain/whatnow.test.ts`, `src/domain/entry.ts`, `src/domain/insights.ts`, `src/domain/insights.test.ts`, `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts`, `src/ai/suggest.test.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/data/peers.test.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, `src/app/Stats.svelte`, `.specify/ai-support.md`, `e2e/reco-log.spec.ts`, `e2e/whatnow.spec.ts`, `src/content/locales/en.json`, `src/content/locales/sk.json`
Touch notes: new `src/domain/reco-log.ts` (+ test), new `src/data/reco-log.ts` (+ test), `src/domain/support.ts` (+ test), `src/domain/whatnow.ts`, `src/domain/entry.ts` (`helped` removed), `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts` (+ test), `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, backup, locales, `.specify/ai-support.md`.

### Step 1 - The log, the outcome and the weighting [opus]
- [x] (domain, storage, backup) `RecoEvent { id, profileId, time, scenarioId, variant, engine: 'rules' | 'model',
      reasons: ReasonCode[], taken: boolean, helped?: 'yes' | 'partly' | 'no',
      districtBefore: string | null, districtAfter?: string | null }`; local only,
      per profile, in backup, never shared. `taken` = the card was opened; "did it
      help?" moves from the entry to the event as three beads (yes / partly / no) at the
      end of the scenario and once more as a soft question on the next what-now within
      48 h if unanswered. `districtAfter` is filled automatically 3 days later from the
      district series. Alpha: bump the DB; `Entry.helped` and its readers go.
- [x] UI of the log (open part of the bullet above): `WhatNow.svelte` loads `listReco`,
      runs `fillOutcomes` (save the changed) and passes `reco` into `supportInput`;
      logs per sheet session (a Map id -> event): an opened card -> `taken: true`
      saved at once, the ids of the last shown result saved as not taken when
      `SupportCards` is destroyed (re-key or close), so a rules list the model answer
      replaces a moment later is never logged as ignored; `districtBefore` =
      `currentDistrict(all, now)`. `SupportCards.svelte`: on the last step three beads
      (`HELPED`, labels `reco.yes|partly|no`) next to Done -> `helped`. `askAgain(log,
      now)` on mount -> a soft card "did <title> help?" with the beads, saved
      `askedAgain: true` when shown. The unused `onchange` prop of WhatNow and its
      callers' handlers go (callers are outside Touches: backlog, or leave the prop).
      Locales: drop `whatnow.helped|nothelped|usual`, `insight.helped`; keep
      `whatnow.didhelp`. `e2e/whatnow.spec.ts` still taps "It helped" and checks
      `usual`: rewrite it to the beads.
- [x] Weighting in the rule engine: per scenario a score from its events (helped yes
      +2, partly +1, no -2, ignored 3 times in a row -1, a better district after +1),
      capped, decaying over 60 days; per variant the same, deciding which variant the
      rules list first. One table in `reco-log.ts`, unit-tested.
- [x] Model input: per eligible scenario only `offered N, helped M` (never times,
      reasons or districts per event); the model chooses ids and a variant from the
      listed ones (validated, else the rules' choice); it never writes text. Plan 64
      left this part open: the prompt already lists `variants: ...` per scenario and
      `SupportResult.variants` is optional (absent = first listed); add `variants` to
      `RESULT_SCHEMA`, `parseModelResult` and `suggestSupport`.
      `ai-support.md` input list updated.
- [x] Patterns: "What helped you" list (scenario, helped / offered) on the patterns page,
      3+ events.
- [x] Review subagent on the prompt diff; fix confirmed findings.
- [x] Check: unit tests (weights, decay, outcome fill, prompt contains only counts);
      e2e: open a scenario, answer "partly", reopen what-now: the order reflects it;
      Playwright MCP 390x844.

### Progress
- Session 1 (2026-12-16): `src/domain/reco-log.ts` (event, `RECO_WEIGHTS` table, decay,
  cap, `pickVariant`, `helpedCounts`, `whatHelped`, `fillOutcomes`, `askAgain`,
  `parseRecoEvent`) + test; `src/data/reco-log.ts` (settings key `recoLog:<profile>`
  in `db.ts`, like the compass; newest 500 kept) + test; backup collects, cleans and
  merges `reco` (an event already on the device is kept as is). DB 14 -> 15.
  `Entry.helped`, `withHelped`, `helpedKey`, `usuallyHelps`, the `helped` insight,
  the per-step taps and the "usual" line in WhatNow are gone; the prompt's "Helped
  before" line is gone until the counts replace it.
- Decisions: `REASON_CODES` now lives in `support.ts` (one list, also the reason
  precedence); `DISTRICT_RANK` moved to `reco-log.ts` with `lighterThan`. "Helped" for
  counts = yes or partly. A better district after counts only for a taken card. The
  ignored penalty is -1 at every third untaken offer in a row (the streak restarts).
  The cap is +-4 per scenario and per variant. A log weight of 1 or more is a
  `helped` hit (reason), a smaller or negative one only moves the score. `askedAgain`
  was added to the event so the soft question is asked once.
- Touches gained `e2e/whatnow.spec.ts` and the two locale files: removing the taps
  breaks that spec, and no other queued plan touches them.

- Session 2 (2026-12-16): the log UI. `WhatNow.svelte` loads the log, saves the filled
  outcomes, feeds `reco` to the rules and logs one event per scenario per sheet (writes
  chained, since `saveReco` reads before it writes); `SupportCards.svelte` has the beads
  on the last step, the soft "did <title> help?" card and `onleave`. Locales: bead
  labels `reco.yes|partly|no`, `reco.ask`; the help "Did it help?" section rewritten;
  the old tap keys and `insight.helped` gone. `e2e/whatnow.spec.ts` rewritten to the
  beads and the soft question.
- Decisions: only the "For me" tab logs and gets `reco` (the log is the person's own
  outcome, advice for someone close is not). The `reco` the rules read stays the one
  loaded when the sheet opened, so the order never moves while the person reads.
  `SupportCards` reads `onleave` once at mount and keeps the last rendered result:
  on a tab switch the props already describe the next tab when it is destroyed. The
  soft card is not shown on the kid sheet. The `onchange` prop stays as `// TEMP`
  (its caller `JournalEntries.svelte` is outside Touches; backlog).
- Model input done in session 2: `summary` lines end with `; offered N, helped M` from
  `helpedCounts` (eligible scenarios only, only when logged); `RESULT_SCHEMA` and the
  system prompt ask for `variants`; `parseModelResult` takes `Allowed { reasons,
  variants }` per id and rejects the whole answer on any unlisted variant (strict, like
  a reason: invalid = the rules' result). `SupportResult.variants` is now required,
  both engines always give it. `ai-support.md` updated. `e2e/ai.spec.ts` joined
  Touches (no other plan touches it): its stub model answer needs `variants`.
  Checked: `npm run check`, `npx vitest run src/ai src/domain` related files.
- Pending (not run here: no browser or stack in the runner): `npm run e2e -- whatnow`,
  `npm run e2e -- ai`, Playwright MCP 390x844 of the beads and the soft card.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow ai`, `git diff --check`; move to
`.todo/.done/`.

- Session 3 (2026-12-16): "What helped you" on Patterns (`Stats.svelte`, section
  `stats-helped`, from `whatHelped`; the title in the variant of the newest event;
  locales `stats.helped|.line|.note`). Review subagent (sonnet) on the prompt diff:
  privacy, output validation and schema hold. Fixed: the model could pick `helped`
  (or any reason, or a scenario with none) the parser then rejects, so the whole
  answer fell back to the rules; the prompt now lists only scenarios with a backed
  reason, each with `reasons: ...`, and `buildPrompt` takes `PromptOption { scenario,
  reasons }`. "offered" is explained as "shown" in the system prompt. Not taken: an
  opened count in the model input (the plan fixes `offered N, helped M`);
  `risingTension` in the prompt is pre-existing and outside this plan.
  New `e2e/reco-log.spec.ts`: answer "Partly" on the last listed exercise, reopen: it
  is listed earlier; after 3 offers it shows on Patterns.
- Checked: `npm run check`, `npx vitest run src/ai src/domain/reco-log.test.ts
  src/domain/support.test.ts src/content`, `git diff --check`. `npm test`: 8 failures
  in face/composer/journal/tune tests, pre-existing and already in the backlog (P1,
  132-concept vocabulary), none in files of this plan.
- Pending (no browser or stack in the runner): `npm run e2e -- whatnow ai reco-log`,
  Playwright MCP 390x844 of the beads, the soft card and "What helped you".

## Done - 2026-12-16
Shipped: the per-profile recommendation log (domain, storage, backup, DB 15), the
three-bead "did it help?" with the soft follow-up, the log-weighted rules (scenario and
variant), model input as counts only with validated variants, "What helped you" on
Patterns. Left out: e2e and the 390x844 browser check were not run here (Pending);
tests beyond the essential ones per AGENTS.md (plan 17).
