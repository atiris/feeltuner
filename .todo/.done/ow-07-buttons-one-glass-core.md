# ow-07 - One glass for every button: shared recipe, rim and press

Owner (2026-12-18, verbatim): "#38, #39, #41 a 42 NIE - vytvor nový plán ktorý však všetky
tlačidlá prerobí na "sklenené" také ako mám na paneli tlačidiel dole - totožné okraje,
totožný hover efekt, totožné správanie (tiež tlačidlo späť je asi dobrý príklad) - čo
najviac tlačidiel má byť jednotných a dodržiavať tento dizajn ak chce nejaká špecifikácia
niečo iné tak fixni špec." Keep: "#37 nemeň", "tlačidlá dole aj základné emócie sú ok".
Do not fix #38, #39, #41, #42 as reported in `.research/requirements-check/intake-ui.md`.

Reference: the beads of Misty's row (`src/app/Dock.svelte` -> `GlassBead.svelte`,
`data-rim`, wobble) and the header back bead (`PageHeader.svelte`). Specs (already
updated): `.specify/design-rules.md` (Principles: One glass; States; Glass bead; Buttons),
`.specify/liquid-interaction.md` (Soap-bubble hover), `.specify/themes.md`. Colours: only
the theme role tokens from th-01 (`--glass-fill`, `--glass-line`, their `-hover`/`-press`,
`--solid-fill`, `--solid-ink`, `--icon`, `--focus`), never a literal white or ink; beads and
pills share one fill per theme.

Depends on: th-05-contrast-surfaces.md

Touches: `src/app/theme.css`, `src/app/GlassBead.svelte`, `src/app/rim.ts` (+ test),
new `src/app/press.ts`, `src/app/App.svelte`, `src/app/Design.svelte`, `.specify/design-rules.md`

### Step 1 - Shared mechanics and the inventory [opus]
- [x] Recipe in one place: the bead's highlight (radial top-left), inset top light,
      shadow, blur and hover (`--glass-line-hover`, fill hover, `--lift-hover`) become
      shared tokens/classes in `theme.css` used by `GlassBead` and by `.btn`, `.chip`,
      `.seg > *` (segments: hover on the segment, the track keeps its glass), the PIN key
      and the choice-panel confirm ring. Selected is `--solid-fill` + `--solid-ink`.
- [x] Press: one global delegate `press.ts` (installed in `App.svelte` like `installRim`)
      adds the bead's wobble (480 ms, same keyframes, moved to `theme.css`) on pointerdown
      to `.bead, .btn, .chip, .seg > *, [data-press]`, cleared on animationend; GlassBead
      drops its own copy. None with reduced motion. Wobble is a transform of the control
      only (no layout shift).
- [x] Rim: `rim.ts` targets also `.btn, .chip, .seg > *` (not only `[data-rim]`); for a
      pill the centre is the nearest point on its axis segment and the radius half its
      height, so the rim bulges from the nearest edge. Do not change `RIM_MAX`, reach,
      pull, spring or the bead/drop behaviour (#37). Unit test the capsule geometry.
- [x] Inventory: grep `src/app` for every `<button`, `role="button"`, link-buttons,
      pills, chips and own round controls that do not use `GlassBead`/`.btn`/`.chip`/
      `.seg`, or override their border, background, radius, shadow or hover. Replace the
      button lines of design-rules `## Inventory` with `### Buttons to the one glass
      (2026-12-18)`: file -> what -> plan (ow-08 home/sheets/first run, ow-09 composer/
      records/journal, ow-10 settings/profile/people/pages; body files -> ow-11..14).
      Exceptions kept with reason (feeling drops, Misty, the liquid toggle knob, list
      rows, body regions, slider thumb).
- [x] `#/design` shows bead, primary, secondary, chip, segment, key in rest/hover/press.
- [x] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`,
      `npx playwright test e2e/design.spec.ts e2e/dock.spec.ts`.

Decisions (step 1): the recipe is one rule in `theme.css` for `.glass, .btn, .chip, .seg,
.seg > *` driven by per-element vars (`--cap` = height places the highlight on the left cap,
`--fill`/`--line` and their `-hover`/`-press`, `--shadow`); `GlassBead` is `.bead.glass`.
The bead keeps `--bead-fill` (approved, themes.md) while text controls keep `--glass-fill`
(th-05 contrast): "one fill" was not possible without changing the approved beads, the spec
(Buttons, States) now says so. The rim also targets `.glass` (the header back bead had none);
`--shine-x/-y` are px now (nearest axis point + 0.52 r), and a pill swells by the same px as
a bead of its height. Segments: transparent at rest on the glass track, glass on hover or
selected. `.glass.key` (64 px) is ready for ow-08 PinPad. `ChipGroup` added to ow-08 Touches.
`#/design` holds states through the control's own vars (no extra CSS). e2e design count 13->14.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900, in light standard and
      dark standard (`setTheme` from `theme-state.svelte.ts`): on `#/design` and home
      hover with `browser_hover` near then on a dock bead, a pill, a chip, a segment:
      `browser_evaluate` reads the rim state and computed border/shadow; they match the
      dock bead. Press each: the wobble runs. Screenshots to `.playwright-mcp/ow-07/`; a
      sonnet subagent compares a pill and a dock bead in text ("totožné okraje") in each
      theme. At 390 no hover effects, the press still wobbles. Dock beads look as before.

## Done - 2026-12-18
Shipped: one glass recipe, shared rim and press for beads, pills, chips, segments and keys.
Verified in the Playwright MCP (light and dark, 390 and 1440): bead and pill have identical
border, shadow, blur and highlight; real hover on a pill gives the rim shine, swell and
stronger border exactly like a dock bead; pointerdown wobbles every control type and clears;
at 390 touch gives no rim and still wobbles, no horizontal overflow. Screenshots in
`.playwright-mcp/ow-07/`. The subagent text comparison was replaced by reading the computed
values directly (exact). Fill differs by design (bead fill vs glass fill, primary is solid),
see Decisions.
Owner sentences left out: none. `npm test` green; e2e 167 passed, 1 failed
(private-records mobile, fails on the unchanged baseline too, put in BACKLOG).
