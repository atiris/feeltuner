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
- [x] Profile F01 (time slider, Play, Patterns) with the fixture, find what recomputes
      over the whole history per week, fix it; a unit test for the pure part if one
      changes; measure again and note the numbers here.
      Cause: `districtWeights` re-summed the whole history for every day (days x entries,
      plus a linear `districtOf` per feeling), in `districtHistory` and in `rewards` (once
      per logged day); City also recomputed `rewards` on every slider frame and kept the
      history in a deep-proxied `$state`. Fix: `districtWeightsAt` carries the decayed
      weights from one moment to the next (one pass), a cached concept -> district map,
      `rewards` uses it, City hoists `rewards` and uses `$state.raw`; stats buckets by Map.
      Node, 1500 entries: districtHistory 138 -> 4 ms, rewards 117 -> 5 ms, familyShares
      15 -> 2 ms. Browser (preview build, driver `.playwright-mcp/s28-city.js`): slider x20,
      Play 3 s, Patterns open and both ranges: no long task (was 390-1665 ms). The same
      fix cleared F03: home open and quick-log save show no long task (was 170-180 ms).

### Step 2 - Journal, home and the save path [opus]
- [x] F02 and F03: window or page the journal, trim the home/save path; measure again,
      note the numbers here; one e2e that the journal with many entries still opens and
      scrolls to an old entry.
      The journal renders 30 days and pages in 30 more when an "Older entries" button
      (also clickable) comes within a screen of the view (IntersectionObserver attachment,
      re-armed per page); a filter change starts again from the newest page; entries and
      events in `$state.raw`. Paging, not windowing: rows keep their natural height and the
      browser's find and scroll position stay simple. Browser, 1500 entries: journal open
      no long task (was 235-292 ms), scrolling down to a 2025 entry (1135 rows paged in) no
      long task, the entry opens. F03 needed nothing more (step 1). E2e
      `journal.spec.ts` "a long journal ...": 200 entries imported, under 100 rows at first,
      wheel down to the first entry and open it (400 entries timed out the import under the
      full parallel suite).

## Findings

Run log: fixture `.playwright-mcp/gen-1500.mjs` seed 6006 (1500 entries 2024-12-02..2026-12-01,
5 notes of 2000 chars, 3 events); drivers `.playwright-mcp/s6-*.js` (run with
`browser_run_code_unsafe` `filename`; globals do not survive between calls, reach a context
by `page.context().browser().contexts()[i]`); desktop CPU, no throttle. Relay for P04:
`PORT=8795 DB_PATH=<scratch>/relay6.db node --env-file-if-exists=.env src/main.ts` in
`../feeltuner-server`.

- [x] F01 P1 - City with 1500 entries: every week step on the time slider is a ~390 ms
      long task (first one 1665 ms), "Play" runs 390 ms tasks back to back, opening
      Patterns ~10 tasks of 400 ms. Where: P01 A02, `City.svelte` / `src/domain/districts.ts`
      or the city layout recomputed over the whole history per week. Expected: < 100 ms.
- [x] F02 P2 - Journal renders all 1500 rows at once: opening it is a 235 ms long task.
      Where: P01 A02, `Journal.svelte`. Expected: paged or windowed, < 100 ms.
- [x] F03 P2 - Home open and a quick-log save each cost a 170-180 ms long task with 1500
      entries (on a fast desktop). Where: P01 A02, home (`Home.svelte`/rewards/drops) and
      the save path. Expected: < 100 ms. Quick log itself 2.2 s, 5 taps (ok).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.

## Done - 2026-12-16
Shipped: one-pass district weights (`districtWeightsAt`) behind city history and rewards, City
without per-frame rewards, raw state for long lists in City and Journal, stats buckets by Map,
journal paging by 30 days. With 1500 entries no long task in city, patterns, journal, home or
quick-log save. Tests: one unit test (carried weights equal fresh sums), one e2e (long
journal). Skipped for plan 17: none beyond the plan list. Nothing left for the backlog.
