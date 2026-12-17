# DS 10 - The body page

Owner, 2026-12-17: the whole "Telo" section is badly designed. It should show the
prototype in `D:/personalspace/FeelTuner/ideas/body-marker/`, let taps pick places and
give each a feeling, simple controls for energy, sleep quality and sleep hours, a state
and a note; saving creates a body record in the journal - one clear page. Spec:
`.specify/home-and-records.md` (Body page, Record types `body`), `.specify/design-rules.md`.

Depends on: ds-09-filter-groups.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- The prototype is outside the repo: its root `index.html` is the latest of v01-v04
  (read it and `preview.png`). Copy only the chosen figure (SVG) into
  `src/assets/body/`; its code is rewritten in the app's components, not pasted.
  Fictional data only.
- Route `#/body` in the page frame (header `FeelTuner – Telo` / `Body`); home's
  "Telesné prejavy", the composer's `body` type (`#/new/body` from `ds-04` redirects
  here) and the menu open it. One page, no steps: figure on top (front / back toggle if
  the prototype has it), marks list under it, then energy, sleep quality, sleep hours
  (the manual's Slider / Scale from `ds-07`), state (body and need states as a
  ChipGroup), note, Save.
- A tap on the figure places a mark at the region; the mark opens a small choice of
  sensation (tight, pain, warm, cold, tingling, heavy, ...) or a feeling (the
  ChoicePanel from `ds-06`, `ring` mode) and an optional strength; a tap on a mark edits
  or removes it. Regions come from the existing region ids (`src/app/body-figure.ts`) so
  scenarios keep matching body marks; extend them if the figure is finer.
- Saving creates one `body` record (existing schema: marks, energy, sleep, states,
  note; add fields only if missing, DB version bump without migration - AGENTS.md).
  Then back to where it was opened, with the usual reward/after flow of a body record.
- Old body UI (`kinds/BodyRecord.svelte`, `BodyMap.svelte`, `BodyAfter.svelte` where
  only it uses them) is deleted; the journal still renders body records
  (`BodyFigure.svelte`).
- Artifact section "Body page": the chosen layout at 390 and
  1440 and the rejected variants. MCP missing: `[~]` with the reason, one backlog line.

### Step 1 - Design the page [opus] [design]
- [ ] Read the prototype, design two or three layouts, pick one; write the decisions
      into this plan's Step 2 bullets and the spec's Body page section; artifact.

### Step 2 - Build it
- [ ] Route, page, figure asset, marks, controls, save; old UI removed; e2e (place two
      marks, set energy and sleep, save, the journal shows the body record).
- [ ] Playwright MCP 390x844 then 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
