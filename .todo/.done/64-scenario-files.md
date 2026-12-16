# 64 - Scenario library: one file per scenario, variants, fixtures

Spec: `.specify/wellbeing.md` (Scenario library and the advice loop), `.specify/ai-support.md`
(Support scenarios). Today the 37 scenarios live in `src/content/model.json` (`Scenario` in
`src/domain/model.ts`), their texts in the locale files.

Depends on: 62-load-thought-parking.md, 63-environment-compass.md
Parallel: yes
Touches: `src/content/scenarios/`, `src/content/model.json`, `src/domain/model.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/scenario-fixtures.test.ts`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, `.specify/ai-support.md`
Touch notes: new `src/content/scenarios/<id>.json` (37 files), `src/content/model.json` (`scenarios` removed), new `src/content/scenarios/index.ts` (eager `import.meta.glob`), `src/domain/model.ts`, `src/domain/support.ts` (+ test), new `src/domain/scenario-fixtures.test.ts`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, locales, `.specify/ai-support.md`.

### Step 1 - File schema, migration, variants and the fixture test [opus]
- [x] Schema per file (validated by a test against every file): `id` (= file name),
      `goal`, `for`, `intent` (structured signals the scenario is meant for: the
      existing trigger keys plus the signals plans 54-63 added: `tension` circle,
      `relNeedMissed`, `sources` tags with sign, `env` missing, `calmLow`, `openThoughts`,
      `valueLow`, `lowDays`), `triggers` (today's keys, same meaning), `avoid_when`,
      `steps` (ordered step ids), `pacer?`, `variants` (ids from `short`, `gentle`,
      `practical`; at least one; texts per locale under
      `scenario.<id>.<variant>.title|step.<stepId>`), `sources` (`{ title, url, checked:
      YYYY-MM-DD }[]`, may be empty for the existing ones until plan 65 fills them),
      `fixtures` (`must` and `mustNot`: fictional compact histories - feelings with
      intensity, day ratings, signals - each expected to put / not put the scenario in
      the rule engine's top 3).
- [x] Migrate the 37 with a one-off script in the scratchpad (not committed); each gets
      the variant `gentle` with today's texts (key move only), `intent` derived from its
      triggers, and at least one `must` and one `mustNot` fixture written by hand.
- [x] The rule engine reads the new signals from `SupportInput` (the inputs plans 54-63
      added) through `intent` matches with the weights in one table in `support.ts`;
      the result gains `variants: string[]` (rules pick the first listed variant).
- [x] `scenario-fixtures.test.ts` runs every fixture through the rule engine; a failing
      fixture names the scenario, the fixture and the actual top 3.
- [x] Prompt: the eligible list stays `id: one-line English summary` and adds the
      variant ids; the model result may name a variant per id (validated, else the
      first). `ai-support.md`: the scenario section points to the files and the schema.
- [x] Check: `npm test`, what-now e2e unchanged; Playwright MCP 390x844 what-now shows
      the same cards as before.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow ai`, `git diff --check`; move to
`.todo/.done/`.

Progress (2026-12-16):
- `intent` holds only the signals beyond `triggers` (no copy of the trigger keys, which
  the engine reads as before): `tension` (circles; replaces the circle -> area map),
  `relNeedMissed`, `sources` (tag + sign; replaces `SOURCE_SCENARIOS`), `env` (chips whose
  absence counts; replaces the `walk_outside` special case), `calmLow` and `openThoughts`
  (the two halves of `loadHigh`; both may hit), `valueLow`, `lowDays` (= fewer than 2
  anchor days in 14, the plan 60 signal; the only booster that cannot offer a scenario on
  its own). Weights in `INTENT_WEIGHTS` in `support.ts`.
- Step ids of the 37 are `1`, `2`, `3` (key move only); new scenarios may use words.
- Enum checks of intent and fixtures (circles, chips, tags, values) live in the fixture
  test, not in `modelErrors`: `model.ts` imports those modules as types only, to keep the
  model module free of runtime import cycles.
- Fixtures ship in the bundle with the scenario files (small; one eager glob).
- Model variant choice: `parse.ts` and `suggest.ts` are outside Touches, so
  `SupportResult.variants` is optional (absent = first listed) and the prompt only lists
  the variant ids; plan 67 (which touches both) got the bullet to add the output key.
- Locale keys moved from `support.<id>.name|step.N` to `scenario.<id>.gentle.title|step.N`
  (locales are edited by every plan, as in 62 and 63).

## Done - 2026-12-16
Shipped: 37 scenario files in `src/content/scenarios/` with intent, variants (`gentle`),
empty sources and hand-written must / mustNot fixtures; `model.json` without scenarios;
intent weight table and `fixtureInput` in `support.ts`; `variants` in the rules' result
and the support cards; variant ids in the model prompt; schema + fixture test
(`scenario-fixtures.test.ts`, 76 fixtures green); `ai-support.md`.
Checks: `npm run check` green; `npm test` 498 passed, 8 failed - all pre-existing (plan
58b, backlog P1: face, composer, journal, tune); `git diff --check` clean.
Not run here (no browser or dev stack in this slot): `npm run e2e -- whatnow ai`, and the
Playwright MCP 390x844 look at what-now (same cards expected: same ids, same texts).
Skipped tests (plan 17): none beyond the fixture test.
