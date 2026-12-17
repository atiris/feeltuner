# DS 05 - Universal design manual, live catalogue, the chained artifact

Owner, 2026-12-17: the app needs a "universal" design manual with components (a fit
slider, combobox, range selector, ...); today a range is balls from smallest to largest
that shift when an "x" appears, and the day rating is of yet another type. The owner
wants to review the design afterwards as an artifact. Spec: `.specify/design-rules.md`
(all, incl. Components and Design artifact), `.specify/liquid-interaction.md`.

Depends on: ds-04-new-route.md

Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design`, so
  the skill is loaded. This plan creates the ONE chained Design artifact "FeelTuner
  design" (a section per design plan, this one "Manual"): record its URL in
  `.specify/design-rules.md` `## Design artifact` and write the line
  `Design artifact: <URL>` under the `Depends on:` line of every queued plan with a
  `[design]` step (ds-10, ds-16 ... ds-21); the runner then tells their sessions to
  continue it.
- Inventory first: every control kind in `src/app` (choices, ranges, ratings, chips,
  tabs, buttons, sheets, cards, inputs, toggles), where each is used, which recipe it
  breaks. List it in the manual's appendix `.specify/design-rules.md` `## Inventory`
  (file -> component), so later plans know what to replace.
- Rewrite `design-rules.md` into the component manual: per component its anatomy,
  states (rest, hover, pressed, selected, disabled, focus), sizes and tokens, when to
  use it, and WHY. Components: glass bead, feeling drop, buttons, chips and filter
  groups, segmented tabs, choice panel, slider / scale / day rating (one family), text
  input and search pill, toggle, card, sheet, header, footer band, toast. Decide the
  open details the owner left (slider thumb and track, the scale's look, the day
  rating's 0-9 look) here; the following plans implement them.
- Live catalogue route `#/design` (dev and prod, not in the menu; linked from help
  "about"): every component in every state, built from the real components, so it
  cannot drift. New components the next plans build appear there as they land.
- Artifact section "Manual": each component and, where a
  choice was made between variants, the chosen one with the rejected ones next to it.
  MCP missing: mark the bullet `[~]` with the reason, add one backlog line; never block
  (the next design plan then creates the artifact).
- No component is rebuilt here except what the catalogue needs to render; the
  replacements are `ds-06` ... `ds-09`.

### Step 1 - Inventory, manual, catalogue, artifact [opus] [design]
- [x] Inventory: `.specify/design-rules.md` `## Inventory` (from a sweep of all of
  `src/app`, 2026-12-17).
- [x] Rewritten manual: per component anatomy, states, sizes/tokens, when, WHY; decide
  the slider thumb/track, the scale's look and the day rating's 0-9 look. Keep
  `## Design artifact` and `## Inventory` as they are. Decided: the value track (6 px
  groove, solid-white fill up to the value, 28 px solid thumb, step dots, digits under
  the day rating's dots and the picked digit in the thumb, clear = second tap); one
  states table (pressed = fill 0.05 / 0.72, no transform); toggle "on" = the selected
  look, not the calm tint. Found `--dur-*` / `--ease-*` used in 17 files but never
  defined (every hover/pour transition was dropped): defined in `theme.css` with a
  reduced-motion override.
- [x] `#/design` route (`src/app/Design.svelte`), linked from Settings > About (help has
  no "about" page; the about block lives in settings), 13 sections from the real
  components; e2e `e2e/design.spec.ts`. Choice panel shows `LanguagePicker` (the only
  searchable list today), the scale `DropScale`; the day rating has no component yet
  (inline digits in `kinds/DayRecord`), so ds-07 adds it to the catalogue.
  `playwright.config.ts` preview gets `--bypass-lock`: Vite 8's project lock refused the
  e2e server while another preview of the project ran on another port.
- [x] Artifact created (Design type, "FeelTuner design"), URL in `design-rules.md` and in
  the `Design artifact:` header of ds-10, ds-16 ... ds-21.
- [x] Artifact section "Manual" filled: canvas.json + artboards per component, chosen
  variant next to the rejected ones (after the manual rewrite). Done (artifact slug
  `a33b0a7f-38cd-4cf2-8aee-459ec4aff565`, no design system: the app's own warm-liquid
  glass look, Inter + Bricolage Grotesque): a `section` note "Manual (ds-05)" and
  `Main.dc.html` (principles, states table, tokens) at 0,0 and `ValueTrack.dc.html`
  (interactive scale and day rating, four rejected variants) at 1320,0, both 1240x1480.
  Open, read `project/canvas.json` and one board first to reuse its look, then one
  board per publish, adding each to `boards`/`order` and growing the section:
  - [x] `Controls.dc.html` 1240x1320 at 0,1600: bead states, feeling drop (picked = white
    ring; rejected: grows 1.12), buttons, chips + poured filter group, segmented tabs
    (rejected: underlined tabs, chip rows as tabs).
  - [x] `Surfaces.dc.html` 1240x1320 at 1320,1600: input + search pill, toggle (chosen
    on = solid white; rejected: calm tint), card, sheet, toast.
  - [x] `ChoicePanel.dc.html` 390x844 at 0,3040 (ring mode, preferred group, search) and
    `PageFrame.dc.html` 390x844 at 470,3040 (header, Misty's row, footer band).
  - [x] The type's "Checking a new canvas" read-through of every board, then the plan's
    Finish.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17

Shipped: the inventory and the rewritten component manual in `.specify/design-rules.md`
(value track decided: groove, solid fill, 28 px thumb, digits under the day rating's
dots; one states table; toggle on = the selected look), the missing `--dur-*` /
`--ease-*` motion tokens, the `#/design` catalogue linked from Settings > About with
`e2e/design.spec.ts`, and the chained Design artifact "FeelTuner design"
(https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc), section "Manual (ds-05)" with six
boards: principles/states/tokens, value track, controls, surfaces, choice panel and
page frame, each chosen variant next to the rejected ones. The read-through of the
boards found nothing to fix.

Left out: no component was rebuilt (ds-06 ... ds-09 do it); the day rating has no
component yet, so ds-07 adds it to the catalogue. Tests: only the catalogue's e2e;
nothing else skipped for plan 17.
