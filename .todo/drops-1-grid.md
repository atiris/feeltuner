# Drops 1 - one drop grid, concept card on long press

WHAT: one layout for every grid of drops and the concept card on a long press.
WHY: owner 2026-12-19 - home 4 x 2, the finder 3 x 4 over the same area, the games
smaller drops; the long-press card exists in some state but is not seen.
Spec: `.specify/design-rules.md` "Drop grid". Affected: `src/app/FeelingDrill.svelte`,
`FeelingGroup.svelte`, `FinderDrops.svelte`, `FinderSheet.svelte`, `HomeDrops.svelte`,
the games list (find from the dock's `cards` bead route `talk`), `ConceptCard.svelte`,
`Design.svelte`, `.specify/home-and-records.md` (one line). No DB change.

## Decisions

- One shared CSS recipe (a `.drop-grid` class in `theme.css` or a small `DropGrid`
  component - pick the one that serves home, finder and games without wrappers):
  columns 3 up to 480 px viewport width, 4 above; the cell width from the home drop
  size, which is the only drop size (finder and games stop shrinking).
- Moving up: the grid's area ends above whatever is open below (finder sheet, games,
  later Misty's options); the grid sits at the top of that area; when the rows need
  more height than the area has, the area scrolls (own scroll thumb as elsewhere), the
  choices below always fully visible. Measure with the sheet's real top, not constants.
- Long press: find where `ConceptCard` is opened today (only `Dock` imports it) and
  why it is not reachable on home; wire a 500 ms still press on every feeling drop
  (home, finder, drill levels) to open it as a `Sheet`; a tap keeps choosing, a press
  that moves cancels. Use `press.ts` if it has the gesture.
- `#/design`: a "Drop grid" section (three drops per row at 390 shown in a 390 px
  frame) and the concept card opened from a sample drop.
- `home-and-records.md`: a dated line pointing to the Drop grid rule.

### Step 1 - Grid and card [opus]
- [ ] Shared grid on home, finder, games; move-up instead of shrink
- [ ] Long press concept card; `#/design` sections; locales if new labels
- [ ] e2e: at 390x844 home shows 3 per row, the finder results the same drop size;
  a long press opens the card
- [ ] Playwright MCP 390x844 then 1440x900 (home, finder open, games, kids mode)
- [ ] `npm run check`, related vitest, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.
