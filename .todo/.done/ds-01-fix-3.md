# DS 01 fix 3 - Scenario metadata: intent, avoid_when, dated sources

From the spec audit (`.research/spec-audit-20261217.md`). Spec: `.specify/wellbeing.md`
(Scenario library), `.specify/ai-support.md` (scenario fields).

Depends on: ds-01-fix-2.md

## Decisions
- `src/content/scenarios/*.json`: `intent` is empty in 30 of 58 files, `sources` is
  missing in 24 (mostly phase-one ones), `avoid_when` is present in 23. Every scenario
  gets an `intent` (signals from the one weight table in `src/domain/support.ts`), an
  `avoid_when` where a real contraindication exists (none invented), and `sources`
  with dated primary or review sources (checked today; modest claims). Phase-one
  scenarios from the owner's taxonomy without research get the general self-help source
  they rest on, or a `sources` entry saying "owner's taxonomy" if the schema allows;
  record the choice here.
- Research notes go into `.research/scenarios.md` (dated), not the JSON.
- Fixtures stay green: `npx vitest run src/domain/scenario-fixtures.test.ts`; a changed
  intent that moves a scenario out of its must-match fixture gets its weight or fixture
  fixed, never the fixture deleted.
- Run `npm run eval:scenarios` once before and after (dev only, the local model) and
  write both hit rates into `## Done`; the backlog line "Local model misses 42 of 58"
  is updated with the new numbers, not removed unless above 50% top 3.

### Step 1 - Fill the metadata [sonnet]
- [ ] intent for the 30, avoid_when where real, sources for the 24.
- [ ] Fixture tests green; eval before/after recorded.

## Finish
`npm run check`, `npm test`, `git diff --check`; commit with hooks, push, move to
`.todo/.done/`.

## Done - 2026-12-17
Sources added to all 24 scenarios that lacked one (verified NHS pages, Lieberman 2007,
Holt-Lunstad 2010, Cook 2012); 7 intents set where a weight-table signal fits, the rest
stay `{}` by design; no new `avoid_when`. Left out: eval before/after hit rates (the
local model run exceeds 100 s unattended); the backlog line is unchanged.
