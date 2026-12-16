# 65 - At least 15 new research-based scenarios

Spec: `.specify/wellbeing.md` (Scenario library). Schema and the fixture test come from
plan 64 (`src/content/scenarios/<id>.json`, `scenario-fixtures.test.ts`). Claims stay
modest ("may help", "many people find"); no diagnosis, no therapy promise.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `src/content/scenarios/`, `src/domain/support.ts`, `src/domain/support.test.ts`, `.research/scenarios.md`, `.specify/ai-support.md`
Touch notes: new `src/content/scenarios/*.json`, locales, `src/domain/support.ts` (only if a new signal weight is missing), `.research/scenarios.md` (new), `.specify/ai-support.md` (the count).

### Step 1 - Research and write the scenarios [opus]
- [ ] Research each with primary or review sources (web search, prefer meta-analyses,
      university or health-service pages; record `checked` dates) into
      `.research/scenarios.md`: what it is, for which pattern, contraindications, the
      steps in plain words, sources. Candidates (at least 15): behavioural activation,
      opposite action, self-compassion break, cognitive reappraisal, cognitive
      defusion, values-based action (`values_based_action`, triggered by `valueLow`),
      three good things, savouring, expressive writing (points to the diary, never
      reads it), physiological sigh, progressive muscle relaxation, implementation
      intentions, nature exposure, sleep routine, social support, brain dump (opens
      thought parking), one task with a timer (focus; a timer step).
- [ ] Each becomes a file with `intent`, `triggers`, `avoid_when` (e.g. no reappraisal
      or defusion during panic or a safety state; expressive writing not with fresh
      grief over 4 intensity), 3-5 steps, 2-3 variants (`short`, `gentle`,
      `practical`), `sources`, and 2+ `must` / 2+ `mustNot` fixtures; sk + en texts
      written natively, kid variants only where the practice suits children.
- [ ] Fill `sources` of the existing 37 where the same research covers them.
- [ ] Fixture test green; no existing fixture broken (re-tune weights or intents, not
      fixtures, unless a fixture was wrong - say which in the progress line).
- [ ] Playwright MCP 390x844: three new scenarios render in what-now in sk and en.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.
