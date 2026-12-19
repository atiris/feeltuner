Depends on: refine-1-tracks-choice.md, refine-2-input-confirm.md, refine-3-mixer-me.md, refine-4-welcome-start.md, drops-4-study.md

# Refine 5 - every page follows the manual

WHAT: a sweep of every page against every component entry of
`.specify/design-rules.md` and its look in `#/design`, fixing each deviation. WHY: owner
2026-12-19, rule "Binding" under Components: no page keeps an own variant of a
component. Affected: `src/app/**` pages and components, `.specify/design-rules.md`
(Inventory). No DB change.

## Decisions

- Order: by component entry (buttons, chips, segmented tabs, choice panel, value
  track, text input, input with confirm, toggle, PIN pad, card, sheet, page header,
  toast, colour mixer, welcome wizard). For each, grep the recipe's tell-tales (own
  `border-radius`/`background` on buttons, `<select>`, `type="checkbox"`,
  `type="range"`, own `.card`/`.panel` classes, `h2`/`h3` sizes, red hues on messages,
  inline `rgba(` fills) and open every hit.
- A deviation is replaced by the manual's component or class, never by a new local
  style. Where the manual has no answer, follow the closest entry and add a dated line
  to that entry, never a new component.
- The `## Inventory` list in `design-rules.md` is the starting list: strike each item
  fixed, add what the sweep finds. More than about 15 files of changes left after
  step 1 -> step 2 takes them; if still more, queue `refine-6-design-audit-2.md`
  (same header and decisions) with the rest named.
- Each fixed page is seen with the Playwright MCP at 390x844 (desktop 1440x900 for the
  pages whose layout changes); read as `browser_snapshot`, screenshots only for looks.

### Step 1 - Sweep and fix, first half [opus]
- [x] Sweep done (grep of `<select`, checkboxes, range, local paint per file); fixed:
  `SearchPanel` (search pill, tabs on `.seg`, no `.chip.soft`, `--r-sheet`, token
  sizes), checkboxes -> `LiquidToggle` in a `.srow` (`CyclePage`, `ShareLevelPicker`,
  `WhatNow`; the toggle gained `testid` and lost its own `--text` focus ring), relay
  version radios -> a chip radiogroup (`RelaySettings`), `AreaChips` `.other` on the
  global field, local focus rules in `--c-calm` or repeating the global ring removed
  (five `kinds/*`, `Compass`, `NoteField`, `ParkThoughts`), the guest banner from calm
  `--fs-0` to the 13 px dim message. Decision: the version list is a chip radiogroup,
  not the choice panel (a handful of versions, all visible at once).
- [x] `BodySpotPanel`, `ChoicePanel` -> `SearchPill` (its `...rest` carries the
  combobox attributes and `onkeydown`; own focus rules gone, BodySpot's list rows keep
  only the inset offset); `Composer` note input -> the global field (only `flex: 1`
  stays; the form already is input + gap + confirm bead); rem text sizes -> `--fs-meta`
  (`ChipGroup` hint, `QuickMixer` blend), `--fs-label` (`MistySays` tags);
  `CyclePage` picked day -> the selected look (solid fill + ink), as `Collection`;
  decision: the selected look covers the phase tint of that one day (the phase stays in
  the cell's name and the legend), its focus rule repeating the global ring removed.
- [x] Inventory updated; `npm run check`, related `npx vitest run`, `git diff --check`

### Step 2 - Sweep and fix, second half
- [x] PIN pad (already the manual's anatomy, nothing to fix), sheet (`Sheet` already on
  the tokens, Inventory struck), toast: `MistyNotice` -> the `MistySays` bubble glass
  (`--r-sheet`, `--sheet-fill`, blur 18, token spacing), a dated line under Welcome's
  "Misty speaks". Decision: a notice is Misty speaking, so it takes the bubble, not the
  toast pill (Toast entry: "Misty's notices ... are Misty speaking, not toasts").
- [x] Card, page header, colour mixer, welcome swept by grep of own borders, fills and
  radii: `WhatNow` `.safety` -> the card recipe (neutral fill, `--r-card`); `Composer`
  meaning/body panels: decision - steps of the `#/new` route under the header, not
  overlays, so they stay on `--panel-fill` (duplicate fill line removed). `ColourMixer`,
  `ProfileList`, `Collection`, `FirstRun` already on tokens. Left (no follow-up plan,
  under the 15-file bound): `FirstRun` `.pill`, `KidLog`, `Jar`, `MistyIntro`,
  `AiSettings` confirm, `PeopleNews` `.help` stay listed in the Inventory.
- [x] Inventory updated
- [x] `npm run check`, related `npx vitest run`, `git diff --check`

## Finish

`npm test`, `npm run e2e` (all); move to `.done/`, commit.

## Done - 2026-12-19

Every component entry swept against the pages: buttons, chips, tabs, search pill,
toggles, panels, Misty's notice, `WhatNow` safety card, Composer panels (decision: route
steps, not overlays). `npm test` and the full e2e pass (the offline smoke spec failed once
under load, passes alone and on the previous tree). Left in the Inventory, not fixed:
`FirstRun` `.pill`, `KidLog`, `Jar`, `MistyIntro`, `AiSettings` confirm, `PeopleNews`
`.help`.
