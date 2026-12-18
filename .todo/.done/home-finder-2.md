# home-finder-2: fade behind the finder, welcome start choices, no body pill

Owner requests of 2026-12-18 left over from the finder fix (commit "fix(finder): ...").

## Steps

1. Finder fade. With many filtered feelings the drops list (FinderDrops in Home's
   `.finder-room`, the window scrolls) must fade out toward and behind the finder sheet
   (FinderSheet, absolutely placed above Misty's row). Today they simply end above the
   sheet's room (`padding-bottom: 14rem`). Idea: wrap the sheet in a non-scrolling box
   with a veil above it (`bottom: 100%`, ~4rem, backdrop blur under a gradient mask) so
   the drops dissolve into the sheet at any scroll position. Check 390x844 and 1440x900.
2. Welcome start step (FirstRun `start`: "Vytvoriť nový profil" / "Obnoviť zo zálohy")
   gets the same design as the vocabulary choice in WhoStep: a fitting picture on top in
   the bead/drop style, a suitable text under it. Owner: "obrázok vhodný hore (asi
   guličkového dizajnu) a pod tým vhodný text".
3. Remove the "Telesné prejavy" pill from home (`home.body`, Home.svelte); the body page
   opens only from Misty's menu. Owner 2026-12-18: "Tlačidlo Telesné prejavy ako
   samostatné tlačidlo som nechcel ... (len z menu)". Replace the older quote in
   `.specify/home-and-records.md` (line ~24, "môže to ostať ako tlačidlo") and fix
   specs/e2e that open the body page from home.
4. Small: `e2e/dock.spec.ts` loops over one bead name; flatten it.

## Checks

`npm run check`, `npm test`, e2e: firstrun, filter-search, dock, body specs.

## Done - 2026-12-18

- Finder fade: FinderSheet sits in a fixed `.dock-room` with a 4rem veil above it (the frame
  band recipe under a gradient mask). The sheet used to be `absolute` in `#app` and scrolled
  away with long lists; now it stays docked. Home's finder room grew to 18rem so the last row
  clears the veil. Checked at 390x844 and 1440x900.
- Welcome start: "Vytvoriť nový profil" first with a hope face drop, "Obnoviť zo zálohy" with a
  joy/calm drop, both with new explanations (en + sk); design-rules records the picture rule.
- Body pill and `home.body` removed; specs and e2e (new-route opens the body page from Misty's
  quick menu, home no longer expects the pill). dock.spec's one-bead loop flattened.
- Skipped tests: none beyond the plan's specs (firstrun, filter-search, dock, body, new-route, home all pass).
