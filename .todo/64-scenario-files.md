# 64 - Scenario library: one file per scenario, variants, fixtures

Spec: `.specify/wellbeing.md` (Scenario library and the advice loop), `.specify/ai-support.md`
(Support scenarios). Today the 37 scenarios live in `src/content/model.json` (`Scenario` in
`src/domain/model.ts`), their texts in the locale files.

Depends on: 62-load-thought-parking.md, 63-environment-compass.md
Parallel: yes
Touches: `src/content/scenarios/`, `src/content/model.json`, `src/domain/model.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/scenario-fixtures.test.ts`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, `.specify/ai-support.md`
Touch notes: new `src/content/scenarios/<id>.json` (37 files), `src/content/model.json` (`scenarios` removed), new `src/content/scenarios/index.ts` (eager `import.meta.glob`), `src/domain/model.ts`, `src/domain/support.ts` (+ test), new `src/domain/scenario-fixtures.test.ts`, `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `src/app/SupportCards.svelte`, locales, `.specify/ai-support.md`.

### Step 1 - File schema, migration, variants and the fixture test [opus]
- [ ] Schema per file (validated by a test against every file): `id` (= file name),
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
- [ ] Migrate the 37 with a one-off script in the scratchpad (not committed); each gets
      the variant `gentle` with today's texts (key move only), `intent` derived from its
      triggers, and at least one `must` and one `mustNot` fixture written by hand.
- [ ] The rule engine reads the new signals from `SupportInput` (the inputs plans 54-63
      added) through `intent` matches with the weights in one table in `support.ts`;
      the result gains `variants: string[]` (rules pick the first listed variant).
- [ ] `scenario-fixtures.test.ts` runs every fixture through the rule engine; a failing
      fixture names the scenario, the fixture and the actual top 3.
- [ ] Prompt: the eligible list stays `id: one-line English summary` and adds the
      variant ids; the model result may name a variant per id (validated, else the
      first). `ai-support.md`: the scenario section points to the files and the schema.
- [ ] Check: `npm test`, what-now e2e unchanged; Playwright MCP 390x844 what-now shows
      the same cards as before.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow ai`, `git diff --check`; move to
`.todo/.done/`.
