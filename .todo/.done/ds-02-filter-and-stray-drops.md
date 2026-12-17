# DS 02 - Feelings filter bug, no stray drops

Owner, 2026-12-17: tapping a chip in the feelings filter makes everything vanish; the
"drop on a background tap" still shows up here and there, and `#/journal` even has
draggable drops. Spec: `.specify/liquid-interaction.md` (The liquid field: a tap on
empty space does nothing), `.specify/home-and-records.md` (Home, filter).

Depends on: ds-01-spec-audit.md

## Decisions
- Filter: the chips combine with AND over the home set (`home-and-records.md`); a chip
  that would leave nothing shows the count line "0" with the clear action, never an
  empty screen without a way back. Find the cause (`src/app/FinderSheet.svelte`
  `toggle`, `src/app/HomeDrops.svelte`, `finder` state) before changing anything; fix
  the cause, not by hiding the fade.
- The same plan fixes the backlog lines "e2e/filter-search.spec.ts fails on main"
  (chip never stable/visible) and "dock e2e bead test fails" (`e2e/dock.spec.ts:73`)
  fix both here (folded from the backlog by ds-01), shared cause or not.
- Stray drops: remove every handler that spawns a splash, pool or drop on a tap or
  click on empty space (field/pond/stage: search `src/gfx/field.ts`, `stage.ts`,
  `static-stage.ts`, `src/app/Pond.svelte`, `City.svelte`, `Lab.svelte` is exempt) and
  the draggable ghost drops in `src/app/JournalEntries.svelte` (`GHOSTS` / `<Pond>`).
  Dead code goes with them (a `Pond` component nobody uses is deleted).
- One e2e for the critical path: home filter - tap "pleasant", drops stay, count shows,
  clear restores the twelve; tap on empty home background adds no drop.

### Step 1 - Fix and remove
- [x] Filter: not reproducible on main (e2e filter-search and dock pass, MCP 390x844 shows 4 of 12 fitting); the e2e now also checks clear restores the twelve. The backlog lines are already gone.
- [x] Removed: Pond.svelte (journal ghosts), the Composer bare-water tap; City tap on a district stays (an object, not empty space).
- [x] Playwright MCP at 390x844 and 1440x900: filter chips, a tap on empty space on
      home, journal, settings, city - nothing appears; console clean.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: stray drops removed (Pond, Composer bare-water tap), filter e2e checks clear restores the twelve; the filter bug did not reproduce on main. MCP check at 390x844 and 1440x900 on home, journal, settings, city: taps on empty space add nothing, console clean. Nothing left out.
