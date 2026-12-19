Depends on: drops-1-grid.md

# Drops 2 - footer row of toggles with the journal bead

WHAT: the row becomes search, journal | Misty | help, games; every bead (and Misty's
options) is a toggle; help gets a book icon; `#/design` shows the row. WHY: owner
2026-12-19; spec `.specify/design-rules.md` "Footer band and Misty's row".
Affected: `src/app/Dock.svelte` (BEADS, `dock-math.ts` `beadPoints` for four beads if
it assumes three), `dock-state.svelte.ts`, `router.svelte.ts`, `Design.svelte`,
locales, `e2e/dock.spec.ts`. No DB change.

## Decisions

- Journal bead: a closed notebook icon, label `nav.journal` (reuse the menu's key).
- Toggle model in `dock-state`: `active: 'search' | 'journal' | 'help' | 'games' |
  'misty' | null` plus `returnTo` (the route and finder state before it turned on).
  On: remember `returnTo`, open its view (search = the finder on home; journal =
  `#/journal`; help = the study `#/help`; games = the games route; misty = his
  options). Off (second tap): go back to `returnTo`. Another bead while one is on:
  switch, keep the first `returnTo`. Navigating elsewhere by other means (header,
  menu, back) turns the active bead off without a return.
- On look: the bead's pressed glass (the solid `pressed` GlassBead as the confirm
  bead uses) with `aria-pressed`; Misty's on look stays his own (no change to the drop).
- Symmetric spacing with two beads on each side, same 14 px -> 1.8x rule; update the
  dock e2e geometry checks to four beads.
- `#/design`: a "Footer row" section rendering the real row's beads in a frame, rest
  and each on state (a static copy of the beads, not the live fixed dock).

### Step 1 - Toggles and journal bead
- [x] BEADS, icons, layout for four beads; toggle state and return
- [x] `#/design` section; locales en/sk
- [x] e2e: each bead on then off returns to the previous view; geometry updated
- [x] Playwright MCP 390x844 then 1440x900 (`#/design` footer row only: the live row sits behind the welcome gate in a fresh profile and is covered by e2e)
- [x] `npm run check`, `npx vitest run src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

Progress (2026-12-19):
- Beads data in `footer-beads.ts` (shared by Dock and `#/design`); help got a book icon, journal a closed notebook. `dock.returnTo` holds the route a toggle started from; an effect clears it when the route leaves journal/help and the finder is closed. Games and Misty keep their menu toggles (overlays, no route to return to).

## Done - 2026-12-19

Shipped: four-bead footer row (search, journal | Misty | help, games) as toggles with return to the previous view, book icon for help, `#/design` footer row section, e2e for each toggle. Full `npm test` green; e2e green except the known relay restore failure (already in BACKLOG) and a smoke offline test that failed once under load and passed alone. Left out: nothing.
