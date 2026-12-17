# DS 05 - Universal design manual, live catalogue, the chained artifact

Owner, 2026-12-17: the app needs a "universal" design manual with components (a fit
slider, combobox, range selector, ...); today a range is balls from smallest to largest
that shift when an "x" appears, and the day rating is of yet another type. The owner
wants to review the design afterwards as an artifact. Spec: `.specify/design-rules.md`
(all, incl. Components and Design artifact), `.specify/liquid-interaction.md`.

Depends on: ds-04-new-route.md

## Decisions
- Design work goes through the `claude-artifacts` MCP: `guide` with intent `design`, then
  follow its answer (the Design canvas type; the manual's artifact uses the Design System
  type). The `design` skill cannot be invoked by a session (`disable-model-invocation`).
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
- Artifact: one chained Design artifact "FeelTuner design manual" (claude-artifacts
  MCP), section "Manual" with each component and, where a choice was made between
  variants, the chosen one with the rejected ones next to it. Record slug and URL in
  `design-rules.md` `## Design artifact`. MCP missing: mark the bullet `[~]` with the
  reason and add one backlog line; never block - a later design plan creates it.
- No component is rebuilt here except what the catalogue needs to render; the
  replacements are `ds-06` ... `ds-09`.

### Step 1 - Inventory, manual, catalogue, artifact [opus]
- [ ] Inventory and rewritten manual.
- [ ] `#/design` route with the existing components; e2e smoke (route renders).
- [ ] Artifact published, slug recorded.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
