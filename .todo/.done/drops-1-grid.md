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
- [x] Shared grid on home, finder, games; move-up instead of shrink
- [x] Long press concept card; `#/design` sections; locales if new labels
- [x] e2e: at 390x844 home shows 3 per row, the finder results the same drop size;
  a long press opens the card
- [x] Playwright MCP 390x844 then 1440x900 (home, finder open, games, kids mode)
- [x] `npm run check`, related vitest, `git diff --check`

Progress (2026-12-19):
- `.drop-grid` class in `theme.css` (flex, `--cols` 3/4, short last row centred, max
  34rem) + `dropSize()` in `drop-grid.ts`; used by home's drill (its children now the home
  size too, design-rules Sizes line updated), `FinderDrops`, `MistyMenu` (kinds and games).
  The `panel` drill keeps its 4-a-row narrow column. `FeelingGroup` unchanged (48 px
  narrow column per the Sizes rule); its drops get the long press via `data-concept`.
- One "open below" top: `dock.menuTop` became `dock.belowTop`, set by `MistyMenu` and
  `FinderSheet` (its real top), each clearing it on destroy. Home bounds `.stack` to end
  16 px above it, content at the area's top, scrolls with its own `ScrollThumb` and a
  1.5rem fade at the edge; a WAAPI glide replaces the old shrink/fade-away. The finder's
  veil and the 18rem padding are gone (drops no longer run under the sheet).
- Long press: `installLongPress` in `press.ts` (500 ms, 10 px slop, swallows the click,
  blocks the touch context menu), installed once in `Dock` for every `[data-concept]`;
  finder drops got `data-concept`. The card was only reachable by `?` before.
- `#/design` "Drop grid" section: 8 basic drops in a 390 px frame (`--cols: 3`), long
  press works there, plus a button that opens the card. Kids mode not driven in the
  browser: it is the same `FeelingDrill` path with `FaceDrop` at the same size.
- e2e `drop-grid.spec.ts` compares per-feeling drop and cell sizes (DropDot jitters the
  size by feeling, so no fixed 76).

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: shared `.drop-grid` (3/4 columns, one drop size) on home, finder and Misty menus, `belowTop` move-up with scroll instead of shrink, long press opens the concept card, `#/design` Drop grid section, e2e `drop-grid.spec.ts`. Kids mode not driven in the browser (same FeelingDrill path). Left out: relay e2e "login name" fails (also before this plan), put in the backlog.
