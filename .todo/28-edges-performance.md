# 28 Edges - smooth with a big history

Depends on: 27-scenario-5-edges.md
Read: `.specify/liquid-interaction.md`, `.scenarios/scenario-5-edges.md` (P01), the files
each finding names.

## Goal
With 1500 entries over two years (scenario 5 fixture) no input in city, journal, home or
quick log causes a long task over 100 ms on a desktop CPU, and the liquid keeps its feel.
Fix by root cause (incremental or cached work, windowing), not by hiding the history.
Every finding is fixed here: nothing goes to `BACKLOG.md`.

### Step 1 - City and stats [opus]
- [ ] Profile F01 (time slider, Play, Patterns) with the fixture, find what recomputes
      over the whole history per week, fix it; a unit test for the pure part if one
      changes; measure again and note the numbers here.

### Step 2 - Journal, home and the save path [opus]
- [ ] F02 and F03: window or page the journal, trim the home/save path; measure again,
      note the numbers here; one e2e that the journal with many entries still opens and
      scrolls to an old entry.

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

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
