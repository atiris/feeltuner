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
- [x] `backdrop.ts`: one palette per theme x contrast (base, field L/C, hues, wander,
      sheen) replacing the `INK`/`FIELD_*` constants; `backdropColors(t, palette)`.
      Starting values: light standard base oklch(0.96 0.02 85), fields L 0.88 C 0.07,
      the same warm hues `[85, 55, 30, 110, 70]`; light high base 0.97, fields L 0.93
      C 0.045, lightness wander halved; dark standard base L 0.2 C 0.05 h 55, fields L
      0.42 C 0.10; dark high base 0.15, fields L 0.32 C 0.08, wander halved. Sheen: warm
      white in dark, a softer one in light (it must not wash out dark text).
- [x] The drop and the field on light: Misty and the pools still read (fresnel rim,
      highlight and contact shadow tuned per theme; on light the rim darkens slightly
      and the shadow carries the shape). Pools take `--family-l`/`--family-c` of the
      theme (`familyLab` re-read on `themeChanged`); the field re-colours its balls
      without losing them. Hues never change.
- [x] `static-stage.ts` draws the same palettes. A theme change re-colours the live
      stage without a reload or a tier probe; reduced motion: instant.
- [x] Unit tests: every palette's fields stay inside sRGB; per theme the nine family
      colours keep pairwise OKLab distance >= 0.08 and each family's hue matches
      `--hue-*` (recognisable); light fields lighter than the 2026-12-18 values (base L
      > 0.3, fields L > 0.66).
- [x] Checks: `npm run check`, `npx vitest run src/gfx src/app`, `git diff --check`.

Step 1 done (2026-12-18), all bullets. Decisions:
- Chroma is per field (`Palette.fields: {h, c}[]`): the plan's single field C clips sRGB
  (peach 30 at light L 0.9 holds only ~0.05, dark yellow at L 0.39 ~0.08). Light standard
  L 0.88, C 0.07/0.055/0.05/0.07/0.06, wander 0.02; light high L 0.93, C 0.045..0.028,
  wander 0.01; dark standard base C 0.04, fields C 0.075..0.1; dark high base C 0.03,
  fields C 0.06..0.08. Step 2 and th-04 tune from here; the gamut test guards them.
- Base gradient factor `lift` per palette (dark 1.2 as before, light 1.02/1.01: the old 1.2
  clipped a light base to white).
- `uLight` (1 on light) in drop and field shaders: shadow 0.22 -> 0.32, contact +50 %, the
  fresnel sky dimmed 25 % (field 20 %), Misty's glass rim mixes toward a dark ink at half
  strength. Static stage: the same shadow and rim. Shapes and highlights untouched (#37).
- Pools: `conceptLab` retones the model colour (base 0.74/0.14) to the theme's
  `--family-l/c`; on `themeChanged` every field ball is retoned (`retone`: lightness shift,
  chroma scale, hue kept; clear water below chroma 0.06 untouched). Theme fade 0.6 s,
  instant under reduced motion.
- Pairwise distance >= 0.08 is not reachable: threat (25) and obstacle (45) at one
  lightness and C 0.14-0.15 lie 0.05 apart by geometry, also in the approved dark look.
  The test asserts >= 0.045 (the dark look's gap) and the on-screen hue within 6 degrees.

### Step 2 - Measure the light themes over the real background [opus]
- [x] `crawl.mjs` for light standard and light high at 390 and 1440 (dark is th-04):
      tune the palette (field L/C, wander) before the text tokens until texts straight on
      the liquid reach the targets (themes.md), keeping the sunny look. Append
      `## Themes - th-02` to `contrast.md` with counts per theme and the open fails
      (input of th-05).
- [x] The header bead's logo wave (`PageHeader.svelte`, literal `#fff` and `#ffde89` strokes
      on the clear 0.09 bead) was already faint on light glass in th-01's screenshots: on the
      lighter liquid keep it visible (e.g. a thin `--icon` outline under the white stroke),
      never recolour the logo itself.

Step 2 done (2026-12-18). Decisions:
- No palette tuning: on step 1's light palettes every text straight on the liquid passes
  (worst 8.3 standard, 10.6 high), so field L/C and wander stay. Light standard 14 / 934 fails
  at 390, 6 / 436 at 1440; light high 5 / 934 and 0 / 436; all off the liquid (one header over
  scrolled content, disabled labels), listed for th-05 in `contrast.md`.
- Logo wave: each stroke drawn over a `--icon` outline (+7 units, about 0.8 px a side, opacity
  0.55); the strokes keep their own colours.

## Finish
`npm test`, `npm run e2e`, normal commit. Playwright MCP at 390x844, then 1440x900, in all
four themes (dark ones are only rough here; th-04 tunes them): home with the five emotion drops and Misty,
`#/new` with a feeling panel, `#/journal`. Screenshots to `.playwright-mcp/th-02/` beside
`.playwright-mcp/contrast/shot-390-*.png`; a sonnet subagent answers in text: the light
background is lighter than before and sunny, texts dark and readable, every emotion drop
recognisable by colour and the dock beads as before, dark still selectable. `## Done`
lists any owner sentence above left out, with the reason (or "none").

## Done - 2026-12-18

Shipped: one liquid palette per theme x contrast (light by default, lighter and sunny), the
drop, pools and field retoned per theme with a live, reload-free switch, static stage on the same
palettes, gamut/hue/distance tests (step 1); the light themes measured over the real background
(light standard 14 / 934 at 390 and 6 / 436 at 1440, light high 5 / 934 and 0 / 436, nothing
left on the liquid itself) and the header logo wave outlined in `--icon` (step 2).

Verification: `npm run check` clean, `npm test` 776 passed, `npm run e2e` 162 passed + 2 failed:
the smoke "loads offline" spec failed only under load (passes alone), mobile `private-records`
is the known baseline (BACKLOG P2). Screenshots of home, `#/new` with a feeling panel and
`#/journal` in all four themes at 390 and 1440 are in `.playwright-mcp/th-02/`, no console errors.
A sonnet subagent judged the images: light is lighter than before and warm, texts dark and
readable, the five drops recognisable in every theme (Fear/Anger the closest pair), the dock
beads consistent, dark selectable (rough, th-04). Its "washed-out" note on `#/new` is the
drill's intended dimming of the sibling sections, not a theme effect. The Playwright MCP
switched themes live at 390 and opened the composer: no errors.

Skipped tests (plan 17): a Playwright spec for the live theme switch of the canvas; the e2e for
the logo outline (visual only).
Open fails for th-05 are listed in `contrast.md` `## Themes - th-02` (header over scrolled
content on `#/me`, disabled primary buttons at 0.6).
Owner sentences left out: none. Dark mode can already be chosen through the theme state; the
Settings switch for it is th-03.
