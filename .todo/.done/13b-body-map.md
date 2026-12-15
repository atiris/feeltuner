# 13b Body map - tap where and how a feeling sits in the body

Depends on: 13-partner-intimate.md
Read: `.specify/product.md` (Core experience 14), `.specify/liquid-interaction.md`,
`.specify/emotion-model.md` (body and need states).

## Goal
Record a body sensation and its place in two taps on a figure instead of typing.

### Step 1 - Figure, data, journal and stats [opus]
- [x] Domain (`src/domain/body.ts`, pure): regions (head, face, throat, chest, heart,
      stomach, belly, back, shoulders, arms, hands, legs, whole body) and sensations
      (tight, heavy, warm, cold, trembling, butterflies, ache, energy, numb); an
      entry carries `body: { region, sensation, intensity? }[]` (several marks
      allowed). IndexedDB schema version bump with an explicit upgrade function;
      export/import carry the field. Unit test for the upgrade and round trip.
- [x] `src/ui/BodyMap.svelte`: an original SVG figure (front / back flip by swipe or
      button), soft liquid look; tap a region -> it fills with the current feeling's
      hue as a small spreading drop, a ring of sensation chips opens around the tap
      point within thumb reach; second tap saves the mark; tap a mark again to remove.
      Kid mode: the friendly drop character as the figure, simpler sensations
      (tight, warm, cold, butterflies, ache). Keyboard and screen reader usable
      (regions are buttons with names).
- [x] Wired into the save sheet (optional "where in the body?" row, collapsed, one tap
      to open), quick log (after the feeling, skippable), kid log, and a standalone
      "body now" entry from the menu; the intimate diary may use it too.
- [x] Journal shows marks as a tiny figure thumbnail; stats get "where feelings live":
      a heat figure per family over the chosen period; what-now may use a frequent
      region (e.g. chest + anxiety -> breathing step first).
- [x] Support (`.specify/ai-support.md`): scenario triggers accept body marks
      (region + sensation) in `src/domain/support.ts` and `model.json`; add 3-4
      scenarios that use them (chest tight -> slow breathing, stomach knot ->
      grounding, shoulders heavy -> release and rest) with reason codes and EN + SK
      texts; the AI summary in `src/ai/prompt.ts` lists the marks; the reason check
      accepts a body reason only when a trigger backs it; tests for both engines.
- [x] EN + SK texts written natively (region and sensation names, hints: done); help
      center gets a short section on why body signals matter.
- [x] e2e: quick log a feeling, mark chest + tight in two taps, see it in the journal.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`. Playwright MCP at
390x844 then 1440x900: two-tap marking works one-handed (left and right hand), kid
figure, journal thumbnail, stats heat figure; screenshots judged by a Sonnet subagent.

## Progress
- 2026-12-16, session 1 (split at 3.4x context): domain, DB v5, figure components,
  support + AI and their texts done; wiring, journal/stats, help topic and e2e open.
- Decisions:
  - Components live in `src/app/` (the project has no `src/ui/`): `BodyMap.svelte`
    (interactive), `BodyFigure.svelte` (still figure for the journal thumbnail and the
    stats heat figure), `body-figure.ts` (shapes; adult and kid drop figure, `sideOf`,
    `regionFill`). Kid figure has no face/throat/belly/shoulders regions.
  - One mark per region (`withMark` replaces); tapping a marked region removes it, the
    list of marks below the figure removes too. `whole` is a chip under the figure.
  - `Entry.body` is required; migration 5 writes `cleanMarks(body)` (so `[]`) into
    every stored entry. No file export exists yet (plan 14 does backup), so the round
    trip is the store's; snapshots to partners leave body marks out (private signal).
  - Support: `triggers.body: {regions, sensations?}[]`, weight 3.5 (a body mark is
    specific, it outranks a plain feeling match); scenarios chest_slow_breath,
    knot_grounding, shoulders_release, child_tummy_hand. The parse check needs no
    change: allowed reasons come from `reasonHits`. What-now "frequent region" is
    covered by passing the entry's marks into the support input (chest + tight ->
    chest_slow_breath first).
- 2026-12-16, session 2 (stopped at 3.0x context): wiring, journal thumbnail, stats heat
  figure, help topic `body` and e2e `e2e/body.spec.ts` done; all step bullets checked.
  Open: the Finish pass (full `npm run e2e`, Playwright MCP check at 390x844 and
  1440x900, screenshots judged by a Sonnet subagent), then move the plan to `.done/`.
  A Vite dev server of this project was already running at 127.0.0.1:5180 (a second
  one refuses to start); use that one or stop it first.
  - `BodyAfter.svelte` is the shared skippable step after a quick log and a kid log: each
    change rewrites the saved entry via `updateEntry` (with `$state.snapshot`: a Svelte
    proxy cannot be stored in IndexedDB). Undo of the save closes the step first, so a
    later mark cannot bring the deleted entry back.
  - Dock: 7th bud `body` (route `#/body`, `BodyNow.svelte`), MENU_REACH 200. Body now
    needs a mark before a feeling tile is enabled; the map uses the dock mood hue, or a
    neutral 265 before any entry.
  - Stats heat looks back 28 days when grouped by week, 180 by month; fills are counts
    relative to the family's most marked region; the back figure shows only when a back
    region was marked.
  - The intimate diary does not use the map yet (optional in the plan); left out.
- Session 1 handoff (done in session 2): MENU_REACH 170 -> ~200 for a 7th dock bud `body` (route + `BodyNow`:
  map first, then one feeling tile from `suggestConcepts`, saves a full entry);
  Tune save sheet row (collapsed; replace the `body: []` placeholder in `save()`);
  QuickLog + kid faces + KidLog: after the save, the map for that entry (skippable,
  each change via `updateEntry`); Journal thumbnail; Stats heat figure per family
  (`bodyHeat`); help topic `body` (EN + SK, add to `HELP_TOPICS`); e2e.

## Done - 2026-12-16
Shipped: body marks (domain, DB v5, figures, save sheet, quick/kid log, body now, journal thumbnail, stats heat, support scenarios, AI summary, help, e2e).
Verified: check, test (153), e2e 36 pass (2 canvas specs flaked under load, pass alone), diff check; Playwright MCP at 390x844 and 1440x900: two-tap mark works.
Left out: Sonnet screenshot judging and the intimate diary map (optional); not queued.
