# th-01 - Themes: role tokens, the theme attribute, light by default

Owner (2026-12-18, verbatim): "tiež si neviem celkom predstaviť to tmavšie pozadie.. spravme
teda aj svetlú / tmavú tému a špeciálny kontrastný režim (teda 4 témy) pričom bude v
nastaveniach prepínač témy: svetlá, automatická, tmavá, a potom kontrast štandardný a vysoký -
sprav na to plány, chcem aby defaultný režim mal svetlé pozadie (asi svetlejšie ako teraz) a
tmavé texty. ale aby bolo možné zvoliť aj tmavý režim." Keep: "tlačidlá dole aj základné
emócie sú ok", "#37 nemeň".

Spec: `.specify/themes.md` (all of it), `.specify/design-rules.md` (Principles: Selected,
Four themes; States; Tokens: Colour roles). Audit and method:
`.research/requirements-check/contrast.md` (scripts in `.playwright-mcp/contrast/`).
This plan does CSS and state; the WebGL background is th-02, the switches th-03.

Touches: `src/app/theme.css`, new `src/app/theme-state.svelte.ts` (+ test), `index.html`,
`src/main.ts` or `src/app/App.svelte` (init), PWA manifest/`theme-color` config,
components with literal white/ink colours (`grep -rn "255 255 255\|oklch(0\.\|--ink-" src/app`)

### Step 1 - Token architecture and state [opus]
- [x] State: `theme-state.svelte.ts` holds `themeSetting: 'light' | 'auto' | 'dark'`
      (default `light`) and `contrastSetting: 'standard' | 'high'` (default `standard`),
      stored per device in the IndexedDB `settings` store (keys `theme`, `contrast`, like
      `tier`), and resolves `theme` and `contrast` with `matchMedia` listeners for
      `prefers-color-scheme: dark` and `prefers-contrast: more` (the latter only raises,
      only while the setting is `auto`; themes.md). It writes `data-theme` and
      `data-contrast` on `<html>`, `color-scheme`, and `<meta name="theme-color">`.
      Export `setTheme`, `setContrast` and a `themeChanged` subscription for the gfx.
      Unit test the resolution table (3 x 2 settings x system dark/light x more/none).
- [x] No flash: mirror the two settings in `localStorage` key `ft-look`; a tiny inline
      script in `index.html` sets the attributes before paint; the boot `<style>` uses
      light colours by default and dark under `[data-theme=dark]`. IndexedDB stays the
      source of truth (`keep.ts` wipe clears both: the next start is light).
- [x] `theme.css`: every colour becomes a role token (design-rules Tokens: Colour roles)
      defined in four blocks, `:root` = light standard, `[data-contrast=high]`,
      `[data-theme=dark]`, `[data-theme=dark][data-contrast=high]`. Starting values, to
      be measured in step 2: light `--text` oklch(0.24 0.03 270), `--text-dim`
      oklch(0.42 0.03 270), glass fill white 0.45, line oklch(0.3 0.03 270 / 0.22),
      solid = ink oklch(0.27 0.05 280 / 0.92) with light text; light high text 0.15,
      dim 0.30, glass white 0.75, line 0.45. Dark standard: text 0.95, dim 0.86, glass
      `rgb(18 10 38 / 0.5)`, line white 0.34, solid white 0.92 + ink, sheet
      `rgb(30 14 12 / 0.6)`; dark high: text 0.99, dim 0.93, glass 0.7, sheet 0.78.
      `--family-l` light 0.64 / dark 0.74, `--family-c` 0.15 / 0.14. `--focus` calm hue,
      L 0.5 light / 0.78 dark. Disabled opacity 0.6. Delete `--ink-*` and every literal
      colour in components (a component keeps none; design-rules Principles).
- [x] The approved looks: the dock beads, the header bead and the feeling drops keep
      shape, highlight, rim, wobble; only `--glass-line` and `--icon` follow the theme.
      Write that adaptation in one line in `themes.md` (What stays) if a value differs
      from the line there.
- [x] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`.
- Progress (2026-12-18): `initTheme()` runs in `main.ts` before the profile chooser mounts.
  Roles added beyond the list (design-rules Tokens): `--panel-fill` (dense drawer/popover/
  composer panels, were ink-1/ink-0 color-mix) and `--scrim`; constant in every theme:
  `--glint`/`--shade` (RGB triples for highlights and shadows), `--drop-ink` (faces and labels
  on a feeling colour), `--bead-fill`/`-hover` (the approved bead keeps its clear 0.09 fill,
  only `--glass-line`/`--icon` follow; noted in themes.md). Artwork keeps literal paint (body
  figures, logo, QR, city lamps, Misty heart; SVG presentation attributes take no var()).
  `--glass-strong`/`--glass-ink` renamed `--solid-fill`/`--solid-ink`; press state added to
  `.btn`/`.chip`; disabled 0.6 on btn, chip, bead, PIN key, toggle. Feeling-hue dots (People,
  menu, body page) use `--family-l`/`--family-c`. The fallback canvas is plain `--bg` until th-02.

### Step 2 - Measure the text tokens on today's background [opus]
- [x] Extend `.playwright-mcp/contrast/crawl.mjs` with `--theme light|dark` and
      `--contrast standard|high` (applied in the page through
      `await import('/src/app/theme-state.svelte.ts')` before the crawl) and a summary
      per theme. Run light standard at 390: tune only the text/glass tokens until the
      texts on glass pass; texts straight on the liquid wait for th-02's background.
      Append `## Themes - th-01` to `contrast.md` (counts per theme, open fails).
- Progress (2026-12-18): light standard `--text-dim` 0.42 -> 0.36, `--card-fill` white 0.40 ->
  0.55 (only these two; the hints on `.glass-card` folds were 3.1-4.5). All four themes crawled
  (190 / 137 / 470 / 376 fails of 934). Light, both contrasts: nothing fails on glass except the
  page header (a clear blur band, so text on the liquid: th-02/th-05) and disabled controls
  (th-05). Dark dim on cards (3.8-4.5) left to th-04 with the dark liquid.

## Finish
`npm test`, `npm run e2e` (themes change every view), normal commit. Playwright MCP at
390x844, then 1440x900, in all four themes (`setTheme`/`setContrast` from the page):
home, `#/settings`, the filter sheet, `#/journal`. Screenshots to `.playwright-mcp/th-01/`; a
sonnet subagent answers in text: light = light surfaces with dark text ("defaultný režim
... tmavé texty"), dark selectable and readable, dock beads and emotion drops unchanged in
shape and behaviour. `## Done` lists any owner sentence above left out (the background is
th-02, the switches th-03), with the reason.

## Done - 2026-12-18

Shipped: every colour in the components is a role token defined for four themes (light
standard by default, light high, dark, dark high); `theme-state.svelte.ts` stores the setting
and the contrast per device, follows the system in Auto, writes `data-theme`/`data-contrast`,
`color-scheme` and `theme-color`; the inline script plus the `ft-look` mirror stop a flash of
the wrong theme. Measured all four themes at 390 (`contrast.md`, Themes - th-01); light texts
on glass all pass. Finish: the boot style in `index.html` now uses `:where()`, because its
`[data-theme=dark] body` colour outranked `--text` (dark high body text stayed at 0.96).
Screenshots in `.playwright-mcp/th-01/` (32, both sizes, four themes, home, settings,
journal, filter sheet); the sonnet review saw light surfaces with dark text, dark surfaces
readable, high visibly stronger, beads and drops unchanged in shape. Most home shots carry
the open filter sheet over from the shot before (the finder stays open on home). The review
also flagged the dock band at 1440 as a milky strip with hard edges; th-01 did not change it.

Verified: `npm run check`, `npm test` (764), `npm run e2e` 163 of 164; the mobile
`private-records` fail is the known baseline (BACKLOG P2).

Owner sentences left out: the light/auto/dark and standard/high switches in Settings (th-03);
"light background, lighter than today" (th-02, the WebGL liquid; the header logo's white wave
handed to it). Dark and high contrast tuning against their own background: th-04, th-05.
Tests skipped for plan 17: none beyond the plan (the resolution table is unit tested; no e2e
for the theme switch until th-03 adds its UI).
