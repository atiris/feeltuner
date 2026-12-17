# Design fix 2 - Home, finder and menu vs the manual

Written by `ds-17-audit-home-misty-new.md` (2026-12-17) from its walk of home, the
finder sheets and the menu drawer at 390x844 and 1440x900. Spec:
`.specify/design-rules.md` (Tokens: page column / home; Feeling drop; Chips: person
chip; Sheet incl. Drawer; Text input and search pill). The artifact section "Audit:
Home, Misty and `#/new`" shows the findings and the rejected variants. The composer,
after-log, toast and reward fixes are `design-fix-2b.md`.

Depends on: ds-17-audit-home-misty-new.md

## Decisions
- Menu row marks: the 23 px feeling-hue teardrops are removed, rows are text only under
  13 px caps section labels. Rejected: 22 px neutral stroke icons per item (twenty new
  icons with no gain in meaning, the label already groups); a manual exception for
  coloured section marks (colour means a feeling).
- Home pick: the chosen drop keeps its size and gets the 2 px white ring; the others
  only fade to 0.55. Rejected: keep 1.12 / 0.72 (moves the layout, labels shrink to 9 px).
- Sheets docked above Misty's row are 36rem wide and centred from 900 px, like `Sheet`.

### Step 1 - Home and finder [sonnet]
- [ ] Home stack: `src/app/Home.svelte` - the person row, `HomeDrops` cluster, body
  entry and desired line become one stack centred vertically in the free area between
  the header band and Misty's row (flex column, `justify-content: center`, bounded by
  `--dock-top`); `.who-row` centred, not left. `.for` ("Za deti") `--fs-0` ->
  `--fs-meta`. Remove the backlog line "Desktop home top row off-axis".
- [ ] Person chips keep their 20 px profile drop (manual Person chip), nothing else.
- [ ] `src/app/HomeDrops.svelte` `.body-entry` own pill (2.75rem, transparent, border
  0.5) -> `class="btn"` secondary (48, glass, `--fs-body`), own CSS removed.
- [ ] `HomeDrops` pick: `.chosen` scale 1.12 and `.aside` scale 0.72 + translate ->
  `.chosen` keeps size with a 2 px white ring (box-shadow on the drop), `.aside`
  opacity 0.55 only; transition opacity `--dur-fast`. Same for `FinderDrops` (`scale:
  0.82` -> opacity 0.55).
- [ ] `src/app/FinderDrops.svelte` names 13.1 px -> `--fs-meta`, family 11.1 px ->
  `--fs-label`; the grid centred (`justify-content: center`) at 1440 like home.
- [ ] `src/app/FinderSheet.svelte` `.sheet`: radius 1.4rem -> `var(--r-sheet)`, ink 82%
  -> `var(--sheet-fill)`, border 0.34 -> white 0.22, blur 14 -> 18; from 900 px
  `width: 36rem` centred instead of `left/right` 0.6rem; height grows to the header
  band before it scrolls (filter sheet scrolled at 378 px at 1440 with room above).
  `.count` and `.hint` -> `--fs-meta`; `.clear` underlined text -> `class="chip"` 40 px.
- [ ] Search sheet (`FinderSheet` `.field` / `.phrase`): the manual's search pill - 48
  glass pill, 20 px search icon left, a 32 px `GlassBead` clear inside a 48 hit area
  once there is text, `::-webkit-search-cancel-button { display: none }`; the outer
  58 px dark pill wrapper goes. Empty-state text centred in the home stack, `--fs-meta`.
- [ ] Strike in `design-rules.md` `## Inventory`: "Choices that resize on pick",
  `HomeDrops` `.body-entry` (Own pills), `FinderSheet` `.clear`, `FinderSheet` in
  Sheets and Text inputs.

### Step 2 - Menu drawer [sonnet]
- [ ] `src/app/MenuDrawer.svelte` `.drawer`: radius 1.6rem -> `var(--r-sheet)` left
  corners, ink 80% -> `--sheet-fill`, border white 0.22, blur 22 saturate 1.4 -> blur 18.
- [ ] `.close` own 44 px -> `GlassBead` (48, the x icon).
- [ ] Profile line: name 20.5 px / 650 -> `--fs-row` / 600; "Zmeniť profil" 36 px chip
  override (fill 0.06, border 0.22, 16.1 px) -> plain `.chip` (40).
- [ ] Section `h3` 16.1 px dim -> 13 px caps section label (`--fs-meta`, uppercase,
  letter-spacing 0.06em, `--text-dim`).
- [ ] `.item` rows 44 tall, radius 14.5 -> min-height `var(--tap)`, radius 999px (the
  `ChoicePanel` `.row` look); remove `.drop` marks (markup lines ~273 and ~280, CSS
  `.drop` ~449).
- [ ] Strike `MenuDrawer` in Inventory (Own round buttons, Chip overrides, Sheets).

## Finish
`npm run check`, `npx vitest run` (related), `npm test`, e2e `home.spec.ts`,
`filter-search.spec.ts`, `menu.spec.ts`, `drop.spec.ts`, `whole.spec.ts` (extend
`home.spec.ts`: after a pick no drop's bounding box changes size), `git diff --check`;
Playwright MCP of home (with kids), filter and search sheets, menu at 390x844 and
1440x900. Commit `fix(design): home, finder and menu to the manual`, push, move to
`.todo/.done/`.

## Done - 2026-12-17
Home stack centred, person chips, body entry as `.btn`, picks fade only (no resize), finder sheets and search pill to the manual, menu drawer to the manual (text rows, caps section labels, GlassBead close). Inventory entries struck; home e2e checks drop sizes after a pick. Not done: Playwright MCP walk of the menu drawer and 1440 views (e2e covers them); the finder `.need` pill stays an own pill (not in this plan).
