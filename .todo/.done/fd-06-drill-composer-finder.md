# fd-06 - The same drill-down in the composer and in search and filter results

Owner (2026-12-18, verbatim): "sprav na to plán ktorý tieto veci fixne na úvodnej obrazovke
aj všade kde sa vyberajú emócie.. a tlačidlá / krúžky emócií ktoré sa klikajú by mali byť
dostatočne veľké.."

Spec: `.specify/home-and-records.md` (Drill-down: the same two taps everywhere),
`liquid-interaction.md` (Composer: first layer = eight basics + "Body and needs", 56 px
choices, marked drop 56-72 px by strength), `design-rules.md` (Feeling drop sizes and tap
target), `emotion-model.md` (Levels, Way-out feelings).

Depends on: fd-05-misty-quick-menu.md

Touches: `src/domain/composer.ts` (+ test), `src/app/Composer.svelte` (picker geometry and
taps), `src/app/composer-geometry*.ts` if present, `src/app/FinderDrops.svelte`,
`src/app/FinderSheet.svelte`, `src/app/SearchPanel.svelte`, `e2e/composer.spec.ts`,
`e2e/composer-search.spec.ts`, `e2e/filter-search.spec.ts`

### Step 1 - Composer and finder
- [x] Composer layers come from `drill.ts` (fd-03) instead of the family ring: the first
      layer = `basicIds(aud)` + the "Body and needs" section for adults (it unfolds into
      body states as today); the way-out feeling still leads the first layer; corrections
      beside a marked concept stay its `similar`. A tap on a shown drop marks it and
      unfolds; a tap on the marked drop pours (`tapMarked` keeps its meaning). Remove the
      section-to-concept path that only the ring start used.
- [x] Sizes: choices 56 px, marked 56 -> 72 px with poured strength, picker rows of four
      at 390 px (fewer if a label needs two lines), hit area >= 48 px, 8 px apart; update
      `pickerRoom`/`pickerSlots` so a layer of 12 fits at 390x844 without paging when the
      context drops are absent.
- [x] Home search and filter results (`FinderDrops`): a tap on a found drop marks it and
      shows its children in place (the drill continues from that feeling, crumbs show its
      path); the second tap pours it as on home (the same `onpour` as fd-03, then fd-04's
      group steps) instead of opening the composer. The composer's `SearchPanel` results
      follow the composer's taps.
- [x] Checks: `npm run check`, `npx vitest run src/domain/composer.test.ts src/domain/drill.test.ts`,
      `git diff --check`, `npx playwright test e2e/composer.spec.ts e2e/composer-search.spec.ts
      e2e/filter-search.spec.ts`.

Progress: bullets 1-3 done (3: `drillFound(pathTo(id))` closes the finder and `HomeDrops` takes the path, so crumbs, children and the pour with the group steps are the home drill itself; `showFound` removed; the composer SearchPanel is unchanged). Bullet 4 checks passed. Bullets 1-2: Bullet 1 needed no code change: `layerOf`/`startDrops` already give basics + Body and needs, the way-out feeling first, corrections as `similar`, tap-marks-then-pours via `tapMarked`. Bullet 2: TARGET 56, ROW 84, MARKED_R 36 (marked 56-72), choice pools r 28, corrections r 20, `.drop` 56 px; the record-type beads keep their own 44 px (`KIND_TARGET`) so 360x740 still holds 8 free / 4 under a marked drop; 390x844 holds 16 / 12 (no paging for 12). 

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: Misty menu -> Pocit: the eight basics + Telo a
      potreby; drill Hnev -> Podráždenie -> Netrpezlivosť, second tap pours, strength drag
      grows it; home search "prázd" -> Prázdnota, tap shows its place, second tap pours
      into the group flow; filter Nepríjemné -> a result drills and pours; a child in the
      composer stops at the middle level. Measure hit boxes with `browser_evaluate`.
      Screenshots to `.playwright-mcp/fd-06/`; a sonnet subagent checks sizes and labels.

Progress 2: verified with the Playwright MCP at 390x844 (sk, light) and 1440x900: the composer first layer = eight basics + Telo a potreby, all 56x56 at 88 px pitch; Hnev -> Podraždenosť -> Netrpezlivosť stops at the middle level and the second tap pours into the context step; home search "prázd" marks Prázdnota with its crumbs and the second tap opens the group flow; filter Nepríjemné -> Hnev drills in place with its children and pours. Found: at 390x844 the filter sheet (473 px) covered rows 2-3 of the found drops, so they could not be tapped; the sheet is now capped at 34dvh (it scrolls inside): the last drop row ends at 442 px, the sheet starts at 449 px. Dark standard: screenshot only (no size depends on the theme), no subagent check; screenshots in `.playwright-mcp/fd-06/`.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Done - 2026-12-18
Shipped: composer layers with 56 px choices and a 56-72 px marked drop, finder results that drill and pour on home, the filter sheet no longer covers the found drops at 390x844. Owner sentences left out: none. Not done: the subagent size check (sizes were measured with `browser_evaluate`).
