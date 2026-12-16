# 90 - One design system: rules, tokens, shared controls

The owner (2026-12-16): the app feels fragmented and glued together; pages do not match,
the home has four different round-button looks. Design canvas (owner's reference):
https://claude.ai/artifact/7wukuNqyAZSsz6TUBDkPgQ (artboards Domov, Filter, Hľadanie,
Composer, Vzor podstránky). This plan writes the rules and the shared pieces; 91-93 apply them.

Parallel: yes
Touches: `.specify/design-rules.md`, `.specify/index.md`, `.specify/liquid-interaction.md`, `src/app/theme.css`, `src/app/GlassBead.svelte`, `src/app/MenuDrop.svelte`, `src/app/Dock.svelte`, `e2e/dock.spec.ts`
Touch notes: `.specify/design-rules.md` (new), `.specify/index.md`, `.specify/liquid-interaction.md`, `src/app/theme.css`, `src/app/GlassBead.svelte` (new), `src/app/MenuDrop.svelte`, `src/app/Dock.svelte`.

Audit facts (2026-12-16, 390x844): 7+ button recipes, 6+ card recipes, radii 0.8/0.9/1/1.1/1.2rem,
border alphas 0.10-0.30 in 8 steps, fill alphas 0.04-0.25 in 8 steps, 3 input styles, 3 header
patterns, 3 "selected" recipes (white 0.25, solid white, teal mix), a hardcoded 9px in Stats.

### Step 1 - The rules (spec)
- [x] Write `.specify/design-rules.md` (WHAT and WHY), link it from `.specify/index.md`:
  - **One round control: the glass bead.** 48 px (hit 48), clear glass: fill white 0.09,
    border white 0.34, top-left highlight, soft drop shadow, blur 10px. Icon 22 px stroke 2,
    menu lines 24 px wide (bigger than today). Selected/open = solid white 0.92 with dark
    ink icon. Disabled = opacity 0.4. Used for menu, search, filter, help, record types,
    back/cancel/confirm, panel close, sub-page back. No other round button exists.
  - **Feeling drops** are the only coloured round things (concept colour, glossy).
  - **One home row**: five slots, symmetric: search, filter | Misty | help, menu. Beads 16 px
    clear of Misty, 60 px apart (centres), equal margins to both edges. The menu bead
    moves from top right into this row (thumb reach); the top keeps only the wordmark.
  - **Misty on home 80 px** (was ~108); talk position size stays in proportion (about 96).
  - **Surfaces**: one card (radius 20 px, white 0.08 fill, 0.18 border, blur 10), one
    floating sheet (radius 24, dark warm glass rgb(70 30 12 / 0.34), 0.22 border, blur 18),
    one pill (999px). Radii: 50% bead, 999px pill, 20 card, 24 sheet - nothing else.
  - **Buttons**: primary = solid white 0.92 pill with dark ink; secondary = glass pill
    (bead recipe as pill); text link only inside prose. Chips = glass pill 40 px,
    selected = primary look. Segmented tabs = pill track with a primary thumb.
  - **Page header**: back bead + title (24 px/600) in one row; section labels 13 px caps.
  - **Type**: 26 home question, 24 page title, 16 row title, 15 body, 13 meta, 12 drop
    label minimum. No px sizes outside the tokens.
  - **Motion**: only the liquid moves; UI fades/springs 200-300 ms; every loop stops with
    reduced motion and on the still tier.
- [x] Update the matching passages of `.specify/liquid-interaction.md` (menu drop top right,
      44 px beads, bead row of three) to point at design-rules.

### Step 2 - Tokens and the bead
- [x] `theme.css`: tokens `--bead`, `--glass-fill`, `--glass-line`, `--glass-strong`,
      `--sheet-fill`, `--r-card`, `--r-sheet`, `--tap`, `--fs-label`, `--fs-meta`,
      `--fs-body`, `--fs-title`, `--fs-question`, spacing `--s-1..--s-5`; global classes
      `.glass-card`, `.btn` (primary/secondary), `.chip` (`aria-pressed`), `.seg`.
- [x] `GlassBead.svelte`: icon slot, `label`, `pressed`, `disabled`, `href|onclick`; press
      wobble from MenuDrop. MenuDrop becomes a GlassBead (bigger three lines); the menu
      drawer still grows out of it (origin = the bead's new place).
- [x] e2e: home shows 5 beads of equal size in one row, symmetric around Misty (±2 px).

## Done

## Done - 2026-12-16

Shipped: `.specify/design-rules.md` (linked from the index, liquid-interaction passages updated);
theme tokens and global `.glass-card`/`.btn`/`.chip`/`.seg`; `GlassBead.svelte`; MenuDrop as a
GlassBead (24 px lines); home row of four beads mirrored around Misty (48 px, 60 px apart, 16 px
clear, menu moved into the row on home, top right on other pages, drawer origin follows it);
dock e2e asserts the symmetric row.

Decisions: `src/app/dock-math.ts` and its test were also changed (not in Touches) because the
row geometry lives there, and a copy in Dock would leave dead code. Misty 80 px needs the liquid
params: backlog. Pending (no stack here): `npm run e2e` dock spec.
