# Design rules

WHAT and WHY of one design system (owner, 2026-12-16): the app felt fragmented, pages did
not match, the home had four round-button looks. An audit found 7+ button recipes, 6+
card recipes, five radii, eight border and eight fill alphas, three input styles, three
header patterns and three "selected" looks. Every screen now draws from the pieces
below; a new look needs a change here first. Tokens live in `src/app/theme.css`.

## Round controls

- **One round control: the glass bead.** 48 px (hit area 48), clear glass: fill white
  0.09, border white 0.34, top-left highlight, soft drop shadow, blur 10 px. Icon 22 px,
  stroke 2; the menu's three lines are 24 px wide. Selected or open = solid white 0.92
  with a dark ink icon. Disabled = opacity 0.4. Used for menu, search, filter, help,
  record types, back, cancel, confirm, panel close and the sub-page back. No other round
  button exists. Why: a round thing that looks the same is learned once.
- **Feeling drops** are the only coloured round things (concept colour, glossy). Why:
  colour always means a feeling, never a control.

## Home row

- Five slots in one row, symmetric around Misty: search, filter | Misty | help, menu.
  Beads are 16 px clear of Misty, 60 px apart (centres), equal margins to both screen
  edges. The menu bead moves from the top right into this row (thumb reach); the top
  keeps only the wordmark. Why: every action sits where the thumb already rests.
- Misty on home is 80 px (was about 108); the talk position stays in proportion
  (about 96). Why: a smaller Misty leaves room for the row and the city.

## Surfaces

- One **card**: radius 20 px, fill white 0.08, border 0.18, blur 10.
- One floating **sheet**: radius 24, dark warm glass rgb(70 30 12 / 0.34), border 0.22,
  blur 18.
- One **pill**: 999 px.
- Radii are 50% (bead), 999 px (pill), 20 (card), 24 (sheet) - nothing else.

## Buttons and choices

- Primary = solid white 0.92 pill with dark ink. Secondary = glass pill (the bead
  recipe as a pill). A text link only inside prose.
- Chips = glass pill 40 px; selected = the primary look. Segmented tabs = a pill track
  with a primary thumb. Why: "selected" has exactly one look.
- Hover (mouse only): clear glass catches more light and rises in its shadow, solid
  glass dims a little; nothing moves or resizes. The header bead never leans toward
  the pointer. Why: every control answers the mouse, while the layout and the header
  stay still.

## Page header and type

- Page header: back bead and title (24 px, weight 600) in one row; section labels 13 px
  caps.
- Type scale: 26 home question, 24 page title, 16 row title, 15 body, 13 meta, 12 drop
  label as the minimum. No px font sizes outside the tokens.

## Motion

- Only the liquid moves. UI fades or springs for 200-300 ms. Every loop stops with
  reduced motion and on the still tier (`liquid-interaction.md`).
