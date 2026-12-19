# Home feelings 3 by 3 on a narrow screen

WHAT: on a narrow screen (up to about 480 px wide) the basic home layout shows the
general feelings in three rows of at most three (8 feelings -> 3, 3, 2, the last row
centred); wider screens keep today's layout. WHY: owner 2026-12-19, four per row is
too dense at 390 px. Affected: the home drops (`src/app/HomeDrops.svelte` ->
`FeelingDrill.svelte` / `FeelingGroup.svelte`, find where the row width is decided),
`.specify/home-and-records.md` (one dated line). No DB change.

## Decisions

- Only the basic layout (no feeling marked, finder closed); the drill-down levels keep
  theirs. The drop size grows to use the freed width only if it stays within the
  manual's feeling drop sizes (`design-rules.md` Feeling drop); otherwise keep it.
- Keep the home within one screen at 390x844 with the header and Misty's row (no
  scroll in the basic layout).

### Step 1 - Three by three
- [ ] Layout change and the spec line
- [ ] Playwright MCP 390x844 (3/3/2) and 1440x900 (unchanged); kids mode too
- [ ] `npm run check`, related `npx vitest run`, `npx playwright test e2e/home.spec.ts`,
  `git diff --check`

## Finish

`npm test`, the affected e2e; move to `.done/`, commit.

## Dropped - 2026-12-19

Replaced by `drops-1-grid.md`: one drop grid for home, finder, games and every list (owner).
