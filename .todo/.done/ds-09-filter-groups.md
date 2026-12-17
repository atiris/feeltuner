# DS 09 - Filter groups poured together, general below, family animations inherited

Owner, 2026-12-17: filter groups should look grouped in the app's style - chips of one
group joined by a poured liquid shape (e.g. Príjemné / Nejednoznačné / Nepríjemné is one
group), with the hint that when you feel several things, you name one feeling first and
then the next; general feelings offered at the bottom, finer shades higher; joy, fear,
anger and the concepts under them in the hierarchy take over their animations wherever
they show. Spec: `.specify/design-rules.md` (Components: Filter groups),
`.specify/home-and-records.md` (Home: drops alive), `.specify/emotion-model.md` (Tree).

Depends on: ds-08-soap-hover.md

## Decisions
- `ChipGroup.svelte`: the chips of one group sit on one continuous liquid band (a
  metaball-like joined outline behind them, the sheet's glass recipe), single- or
  multi-select per group; groups separated by a gap. Used by the home filter sheet
  (`FinderSheet.svelte`) and the composer's search panel filter (`SearchPanel.svelte`).
- The valence group (pleasant / ambiguous / unpleasant) gets the hint line under it
  (sk native, en; keys `filter.hint.several`).
- Order where feelings are offered as a list or stack (finder results, composer
  layers, filter results): general (top feelings of a family, `level` core) at the
  bottom, near the thumb; finer shades higher; the finest at the top.
- Family animation inheritance: the animation is chosen by the concept's family (via
  the tree root), not by a list of five ids, in every place a feeling drop renders
  (home, finder, composer, journal, `#/design`). One function in `drop-style.ts`.
- Fold here: backlog "Composer search panel overlaps the arc at 390x844" if it still
  happens after `ds-04`.
- e2e: open the filter, the groups render, picking a valence chip keeps drops visible.

### Step 1 - Groups, order, animations
- [x] ChipGroup and both filter sheets; hint.
- [x] General-bottom order; family animation by tree root everywhere.
- [x] Screens 390x844 and 1440x900 checked; catalogue entry.

## Done - 2026-12-17
Shipped: `ChipGroup.svelte` (one glass band per group, 16 px between groups, hint
`filter.hint.several` under the tone group) in `FinderSheet` and `SearchPanel`, plus a
catalogue entry; `finderIds` lists the three finer shades above the nine general ones and
`filterConcepts` lists the finest first, general last; `motionOf` in `drop-style.ts` picks
the motion of a feeling by its tree root (joy, sadness, fear, anger, disgust), applied in
`DropDot` and `FaceDrop` through `motion.css`, so every drop that shows a descendant moves.
Decisions: the model has no "ambiguous" valence chip, so the tone group keeps its two chips;
the Playwright MCP browser stayed on an empty home, so the screens were checked with a
throwaway Playwright test and screenshots instead. Not verified: the composer arc order
(which end of the arc is near the thumb) and the backlog item "Composer search panel
overlaps the arc" - left in the backlog.
