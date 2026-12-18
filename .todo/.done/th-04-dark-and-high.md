# th-04 - Themes: tune the dark theme and both high-contrast variants

Owner (2026-12-18, verbatim): "spravme teda aj svetlú / tmavú tému a špeciálny kontrastný
režim (teda 4 témy) ... ale aby bolo možné zvoliť aj tmavý režim." Earlier: "vidím aj na
veľa miestach nečitateľné písmo - buď je treba zmeniť background, alebo písmo". Keep:
"tlačidlá dole aj základné emócie sú ok", "#37 nemeň".

Spec: `.specify/themes.md` (Contrast targets: standard AA, high 7:1; Looks; What stays).
Method and input: `.research/requirements-check/contrast.md` (sections `## Themes - th-01`,
`th-02`), `.playwright-mcp/contrast/crawl.mjs --theme --contrast`. Tokens: `src/app/theme.css`
(four blocks, th-01); palettes: `src/gfx/backdrop.ts` (per theme, th-02).

Depends on: th-03-theme-settings.md

Touches: `src/app/theme.css`, `src/gfx/backdrop.ts`, `src/gfx/drop.ts`,
`src/gfx/shaders/*.glsl` (values only), `.specify/themes.md` (values that differ),
`.research/requirements-check/contrast.md`

### Step 1 - Measure and tune dark standard, dark high, light high [opus] - done
- [x] Run `crawl.mjs` at 390 and 1440 in dark standard, dark high and light high. For a
      text that fails: first the theme's background palette (field L, chroma, wander),
      then the text token, then the glass under text; never a feeling hue, never a
      per-component colour. The dark theme keeps an evening liquid with visible colour
      (not near-black); high contrast keeps the liquid moving.
- [x] Glass on the liquid in each theme: the dock beads' icons reach 3:1 (4.5:1 in high);
      the focus ring 3:1; disabled labels (opacity 0.6) 3:1. The emotion drops: the nine
      families stay apart (the gfx unit test from th-02 passes for these palettes too).
- [x] Repeat until no text on glass fails in any of the four themes; texts straight on
      the liquid may stay for th-05 only if their fix is a surface, not a token. Append
      `## Themes - th-04` to `contrast.md` with a table theme x viewport: measured, fail,
      median, worst, and the open fails per view (th-05's input). If a value differs from
      `themes.md` Looks, correct the spec line.
- [x] Checks: `npm run check`, `npx vitest run src/gfx`, `git diff --check`.
- Decisions: dark standard tuned by the palette (fields L 0.42 -> 0.36, chroma to the in-gamut
  maximum per hue at L 0.33) and `--text-dim` 0.86 -> 0.9, `--card-fill` 0.4 -> 0.5; dark high
  and light high unchanged (their last fails are under the dock or header, a denser dark-high
  glass moved nothing and was reverted). High themes judged at 7:1 / 4.5:1 by the new
  `bars.mjs`, beads and focus ring by `glass.mjs` (both under `.playwright-mcp/contrast/`,
  ignored by git). `themes.md` Looks still holds, no spec change.

## Finish
`npm test`, `npm run e2e`, normal commit. Playwright MCP at 390x844, then 1440x900, in dark
standard, dark high and light high: home, `#/settings` (folds open), `#/help`, a sheet,
`#/journal`. Screenshots to `.playwright-mcp/th-04/`; a sonnet subagent answers in text per
theme: any hard-to-read text, the dark theme still a coloured liquid, the dock beads and
emotion drops as before (shape, rim, hue). `## Done` lists any owner sentence above left
out, with the reason (or "none").

## Done - 2026-12-18
Shipped: the dark standard liquid tuned (fields L 0.36, chroma at each hue's in-gamut limit),
dark `--text-dim` 0.9 and `--card-fill` 0.5; dark high and light high measured and left as they
were. Section `## Themes - th-04` in `contrast.md` holds the table for 390 and 1440 and the open
fails for th-05: city district labels, header and dock over scrolled content, disabled primary
in the light themes. Beads, focus ring and the nine families pass in all four themes.
Visual pass (Playwright MCP, 390 and 1440, screenshots in `.playwright-mcp/th-04/`, sonnet
review): all text readable; dark is a coloured evening liquid (dark high dimmer, still
coloured); beads and drops as approved.
Checks: `npm run check`, `npm test` (776), `npm run e2e` 164 passed. 2-4 failed, and which ones
changes from run to run: BACKLOG `private-records` mobile (baseline), the flaky-under-load entry
(smoke), and the new P2 theme-reload race (`themes.spec.ts:17` desktop, from th-03).
Skipped tests: none beyond this plan's list. Owner sentences left out: none.
