# DS 05 - Universal design manual, live catalogue, the chained artifact

Owner, 2026-12-17: the app needs a "universal" design manual with components (a fit
slider, combobox, range selector, ...); today a range is balls from smallest to largest
that shift when an "x" appears, and the day rating is of yet another type. The owner
wants to review the design afterwards as an artifact. Spec: `.specify/design-rules.md`
(all, incl. Components and Design artifact), `.specify/liquid-interaction.md`.

Depends on: ds-04-new-route.md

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
- [ ] Inventory and rewritten manual.
- [ ] `#/design` route with the existing components; e2e smoke (route renders).
- [ ] Artifact created, its URL recorded and written into the later design plans' headers.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
