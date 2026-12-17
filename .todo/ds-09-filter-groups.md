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
- [ ] ChipGroup and both filter sheets; hint.
- [ ] General-bottom order; family animation by tree root everywhere.
- [ ] Playwright MCP 390x844 then 1440x900; catalogue entry.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
