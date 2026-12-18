# th-02 - Themes: the light liquid background, and the background per theme

Owner (2026-12-18, verbatim): "chcem aby defaultný režim mal svetlé pozadie (asi svetlejšie
ako teraz) a tmavé texty. ale aby bolo možné zvoliť aj tmavý režim." Earlier: "vidím aj na
veľa miestach nečitateľné písmo - buď je treba zmeniť background, alebo písmo". Keep:
"tlačidlá dole aj základné emócie sú ok", "#37 nemeň".

Spec: `.specify/themes.md` (Looks, Contrast targets, What stays),
`.specify/liquid-interaction.md` (The background, The Drop, tiers). Method:
`.research/requirements-check/contrast.md` and its `crawl.mjs` (theme options added by th-01).
State: `src/app/theme-state.svelte.ts` (`theme`, `contrast`, `themeChanged`; th-01).

Depends on: th-01-theme-tokens.md

Touches: `src/gfx/backdrop.ts`, `src/gfx/shaders/backdrop.frag.glsl`, `src/gfx/static-stage.ts`,
`src/gfx/drop.ts`, `src/gfx/shaders/drop.frag.glsl`, `src/gfx/field-pass.ts`,
`src/gfx/shaders/field.frag.glsl`, `src/gfx/color.ts`, `src/gfx/stage.ts`,
`src/app/stage.svelte.ts`, `src/app/CanvasLayer.svelte`, related `src/gfx/*.test.ts`

### Step 1 - Palettes and live switch [opus]
- [ ] `backdrop.ts`: one palette per theme x contrast (base, field L/C, hues, wander,
      sheen) replacing the `INK`/`FIELD_*` constants; `backdropColors(t, palette)`.
      Starting values: light standard base oklch(0.96 0.02 85), fields L 0.88 C 0.07,
      the same warm hues `[85, 55, 30, 110, 70]`; light high base 0.97, fields L 0.93
      C 0.045, lightness wander halved; dark standard base L 0.2 C 0.05 h 55, fields L
      0.42 C 0.10; dark high base 0.15, fields L 0.32 C 0.08, wander halved. Sheen: warm
      white in dark, a softer one in light (it must not wash out dark text).
- [ ] The drop and the field on light: Misty and the pools still read (fresnel rim,
      highlight and contact shadow tuned per theme; on light the rim darkens slightly
      and the shadow carries the shape). Pools take `--family-l`/`--family-c` of the
      theme (`familyLab` re-read on `themeChanged`); the field re-colours its balls
      without losing them. Hues never change.
- [ ] `static-stage.ts` draws the same palettes. A theme change re-colours the live
      stage without a reload or a tier probe; reduced motion: instant.
- [ ] Unit tests: every palette's fields stay inside sRGB; per theme the nine family
      colours keep pairwise OKLab distance >= 0.08 and each family's hue matches
      `--hue-*` (recognisable); light fields lighter than the 2026-12-18 values (base L
      > 0.3, fields L > 0.66).
- [ ] Checks: `npm run check`, `npx vitest run src/gfx src/app`, `git diff --check`.

### Step 2 - Measure the light themes over the real background [opus]
- [ ] `crawl.mjs` for light standard and light high at 390 and 1440 (dark is th-04):
      tune the palette (field L/C, wander) before the text tokens until texts straight on
      the liquid reach the targets (themes.md), keeping the sunny look. Append
      `## Themes - th-02` to `contrast.md` with counts per theme and the open fails
      (input of th-05).
- [ ] The header bead's logo wave (`PageHeader.svelte`, literal `#fff` and `#ffde89` strokes
      on the clear 0.09 bead) was already faint on light glass in th-01's screenshots: on the
      lighter liquid keep it visible (e.g. a thin `--icon` outline under the white stroke),
      never recolour the logo itself.

## Finish
`npm test`, `npm run e2e`, normal commit. Playwright MCP at 390x844, then 1440x900, in all
four themes (dark ones are only rough here; th-04 tunes them): home with the five emotion drops and Misty,
`#/new` with a feeling panel, `#/journal`. Screenshots to `.playwright-mcp/th-02/` beside
`.playwright-mcp/contrast/shot-390-*.png`; a sonnet subagent answers in text: the light
background is lighter than before and sunny, texts dark and readable, every emotion drop
recognisable by colour and the dock beads as before, dark still selectable. `## Done`
lists any owner sentence above left out, with the reason (or "none").
