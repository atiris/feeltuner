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
  Neighbours (beads and Misty) keep 14 px clear room on a 390 px phone, growing
  linearly to 1.8 times at 900 px and wider (`home-and-records.md`); equal margins to
  both screen edges. The menu bead sits in this row (thumb reach); the top holds only
  the page frame header. Why: every action sits where the thumb already rests.
- Misty on home is 80 px (was about 108); in the talk position he is full size. Why: a
  smaller Misty leaves room for the row and the drops above it.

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

## Components (owner, 2026-12-17)

The manual grows into a universal component manual with a live catalogue in the app;
every screen uses these, and a new kind of control is added here first. Why: the same
job had different controls on different pages (a range as growing balls, the day
rating as digits, the language list as its own panel).

- **Choice panel** (combobox), for every choice from many options (language, concept,
  group, area, ...): search field on top, the list below; the preferred options first,
  then all alphabetically (the preferred ones again among them). A tap confirms; where a
  choice needs care, a tap marks the row and a confirm ring appears at its right end,
  and a tap on the ring confirms, so confirming is never far down the panel. With the
  on-screen keyboard open the panel shortens to stay fully visible above it.
- **Slider, scale and day rating** are one family: one look for a value on a range.
  Nothing grows or shifts when a value is picked or cleared (no balls from small to
  large, no "x" that pushes the row). Every scale's name says what it measures (the
  family atmosphere's "Teplo" is renamed or explained).
- **Filter groups**: chips of one group (pleasant / ambiguous / unpleasant, ...) are
  visibly poured together into one liquid shape, so a group reads as a group; the
  general choices sit at the bottom, finer shades higher. The feelings filter says:
  if you feel several things at once, name one first, then the next.
- **Footer band**: the bead row's band, opaque like the header's (`home-and-records.md`,
  Page frame).
- Tabs are a segmented pill track, never underlined text.

## Design artifact

One chained Design artifact on claude.ai, "FeelTuner design", shows the manual, the
body page and every audited area for the owner to review after the queue ran: a section
per design plan, one new version per plan, the rejected variants next to the chosen
one. Why one: the owner reviews the design as a whole, and a later section can point
at an earlier one. The repository stays the source of truth: this file and the plans
hold every decision; the artifact shows them. The first design plan records the URL
here and in the `Design artifact:` header of the later design plans, which continue it.

URL: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc (created by ds-05, 2026-12-17).
Live catalogue in the app: `#/design` (not in the menu; linked from Settings > About),
built from the real components.

## Inventory

Where the app breaks the manual today (2026-12-17, `src/app`), file -> what to replace.
Later plans replace these and strike them here.

- **Ranges and scales, four looks**: `DropScale` growing balls with a 1.12 pick
  (`kinds/BodyRecord`, `kinds/IntimateRecord`, `kinds/PartnerRecord`,
  `kinds/PeopleRecord`, `Composer` pain); a `×` clear that appears only after a pick
  shifts the row (`kinds/PartnerRecord`, `kinds/PeopleRecord`); day rating as ten digit
  chips 2-2.6rem (`kinds/DayRecord`); digit chips 2.75rem (`Compass`); native range
  (`EntrySheet` with a growing DropDot, `City` scrubber, `SoundSettings`). -> ds-07.
- **Choices that resize on pick**: `HomeDrops` (1.12 / 0.72), `FinderDrops` (0.82).
- **Choice lists**: `LanguagePicker` (own trigger pill, rows radius 0.9rem) is the
  only searchable list. -> ds-06 choice panel.
- **Tabs not on the `.seg` track**: `SearchPanel`, `WhatNow` (chip rows),
  `kinds/BodyRecord`, `kinds/PartnerRecord`, `kinds/PeopleRecord` (`.chip.step`
  2.25rem), `Stats` (aria-pressed chips). Only `Journal` uses `.seg`.
- **Own round buttons instead of the glass bead**: `kinds/DiaryRecord` `.bead` 44px,
  `MenuDrawer` `.close` 44px, `FirstRun` `.confirm`, `HelpLink` 2.75rem, `EntrySheet`
  `.x`, `SearchPanel` `.close`, `JournalEntries` `.remove`, `kinds/DayRecord`
  `.note-bead` 2rem, `MistyNotice` close, `PinPad` keys 4.4rem, `Home` `.bead` pill.
- **Own pills**: `Toast` undo, `HomeDrops` `.body-entry`, `FinderDrops` `.need`,
  `LanguagePicker` trigger, `BodyMap` `.sense`. Underlined text buttons outside prose:
  `FinderSheet` `.clear`, `WhatNow` `.link`, `Me` `.welcome`.
- **Chip overrides**: `BodyAfter` (text colour fill, 2.75rem), `MenuDrawer` (36px),
  `SourceChips` `.small` 2rem and `.minus`, `BodyMap` `.mark` coloured, `MistySays` li.
- **Own cards**: `FirstRun` `.card`/`.choice`, `WhatNow` `.step`/`.anchor-card`/`.safety`,
  `KidLog` faces, `ProfileList` `.who`, `JournalEntries` rows, `Collection` shelf, `Jar`,
  `MistyIntro`, `AiSettings` confirm, `PeopleNews` `.help`.
- **Sheets and panels**: `Sheet` itself (radius 1.6rem, ink-1 88%, not `--r-sheet` and
  `--sheet-fill`); own panels in `FinderSheet`, `SearchPanel`, `MenuDrawer`,
  `kinds/DiaryRecord`, `Composer`, `HomeDrops` `.after`. Only `MistySays` uses the tokens.
- **Text inputs**: own fields in `AreaChips` `.other`, `FirstRun` `.pill`,
  `SearchPanel` and `FinderSheet` `.phrase`, `Composer` panel input.
- **Toggle**: `LiquidToggle` is the only one (own border 0.22, fill 0.07, "on" a calm
  tint); plain checkboxes in `People`, `ShareLevelPicker`, `WhatNow`.
- **Toasts**: `Toast` (ink-1 85%); look-alikes `MistyNotice`, `RewardMoment`.
- **Tokens missing**: no pill radius or chip height token (999px, 40px literals); the
  card's 0.08 fill and 0.18 border are literals.
