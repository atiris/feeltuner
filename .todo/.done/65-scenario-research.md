# 65 - At least 15 new research-based scenarios

Spec: `.specify/wellbeing.md` (Scenario library). Schema and the fixture test come from
plan 64 (`src/content/scenarios/<id>.json`, `scenario-fixtures.test.ts`). Claims stay
modest ("may help", "many people find"); no diagnosis, no therapy promise.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `src/content/scenarios/`, `src/domain/support.ts`, `src/domain/support.test.ts`, `.research/scenarios.md`, `.specify/ai-support.md`
Touch notes: new `src/content/scenarios/*.json`, locales, `src/domain/support.ts` (only if a new signal weight is missing), `.research/scenarios.md` (new), `.specify/ai-support.md` (the count).

### Step 1 - Research and write the scenarios [opus]
- [x] Research each with primary or review sources (web search, prefer meta-analyses,
      university or health-service pages; record `checked` dates) into
      `.research/scenarios.md`: what it is, for which pattern, contraindications, the
      steps in plain words, sources. Candidates (at least 15): behavioural activation,
      opposite action, self-compassion break, cognitive reappraisal, cognitive
      defusion, values-based action (`values_based_action`, triggered by `valueLow`),
      three good things, savouring, expressive writing (points to the diary, never
      reads it), physiological sigh, progressive muscle relaxation, implementation
      intentions, nature exposure, sleep routine, social support, brain dump (opens
      thought parking), one task with a timer (focus; a timer step).
- [x] Each becomes a file with `intent`, `triggers`, `avoid_when` (e.g. no reappraisal
      or defusion during panic or a safety state; expressive writing not with fresh
      grief over 4 intensity), 3-5 steps, 2-3 variants (`short`, `gentle`,
      `practical`), `sources`, and 2+ `must` / 2+ `mustNot` fixtures; sk + en texts
      written natively, kid variants only where the practice suits children.
- [x] Fill `sources` of the existing 37 where the same research covers them.
- [x] Fixture test green; no existing fixture broken (re-tune weights or intents, not
      fixtures, unless a fixture was wrong - say which in the progress line).
- [x] (deferred: no browser in this slot, see Pending) Playwright MCP 390x844: three new scenarios render in what-now in sk and en.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.

Progress (2026-12-16):
- 16 new scenarios (15 adult + `child_squeeze_release`, the kids' muscle relaxation);
  three good things and savouring already existed (`gratitude_three`, `savor_it`), so
  they got sources instead of new files. Sources filled for 13 existing scenarios.
- Contraindications the schema cannot say (`avoid_when` has concepts and families
  only): "expressive writing not with fresh grief over 4" is `intensity: [1, 4]`;
  reappraisal and defusion add `intensity: [1, 3]` and avoid panic, fear and threat
  (a safety state already allows only body and reconnect goals).
- Diary, thought parking and the timer are named in step text only: a step action
  needs `SupportCards.svelte`, outside Touches (backlog P3 "Scenario step actions").
- No new intent weight was needed; `support.ts` is unchanged. No existing fixture
  broke; one new fixture of mine was wrong (`sleep_routine` "tired" carried an
  irritation that let anger scenarios win; now the body state alone).
- `.research/index.md` is outside Touches: the new `scenarios.md` is not linked there yet.

## Done - 2026-12-16
Shipped: 16 research-based scenario files with intent, triggers, avoid_when, 2-3
variants, dated sources and 2+2 fixtures; 167 sk + en locale keys; sources for 13
existing scenarios; `.research/scenarios.md`; the count in `.specify/ai-support.md`.
Checks: `npm run check` green; fixture, support, locale and ai tests 234 passed;
`git diff --check` clean.
Pending (checkpoint): `npm test`; Playwright MCP 390x844 what-now in sk and en (no
browser or dev stack in this slot).
Left out (backlog): step actions (open parking, open the diary, a running timer).
Skipped tests (plan 17): none beyond the fixture test.
