# ow-05 - Readable text: tokens first

Owner (verbatim): "Fixni kontrast textov (môže byť na tieto drobnosti jeden/viac plánov)";
earlier: "vidím aj na veľa miestach nečitateľné písmo - buď je treba zmeniť background,
alebo písmo". Keep: "tlačidlá dole aj základné emócie sú ok", "#37 nemeň".

Source: `.research/requirements-check/contrast.md` (2026-12-18 audit: 938 of 1105 texts
fail AA; ranked causes; scripts `.playwright-mcp/contrast/crawl.mjs`, `lib.mjs`).
Spec: `.specify/design-rules.md` (Tokens: Contrast; States; Sheet).

Touches: `src/app/theme.css`, `src/app/Dock.svelte`, `src/app/PageHeader.svelte`,
`src/app/GlassBead.svelte`, `.specify/design-rules.md`

### Step 1 - Token changes (contrast.md causes 1, 2, 5)
- [ ] Read `contrast.md` fully. Decisions (from its simulation; adjust a value only if the
      re-measure below shows it short of AA):
      `--glass-fill` -> dark tinted glass `rgb(18 10 38 / 0.5)`, and the same for every
      white 0.08-0.09 literal under text in `theme.css` (`.glass-card`, `.seg`, inputs,
      textarea, fold summaries); its hover pair darker-lighter accordingly (e.g. 0.42).
      Keep `--glass-line` white 0.34, `--glass-strong` and `--glass-ink`.
      `--sheet-fill` -> `rgb(30 14 12 / 0.6)`. `--text-dim` -> `oklch(0.88 0.015 265)`.
      Disabled `.btn`, `.chip`, bead: opacity 0.4 -> 0.6.
- [ ] Owner-approved looks stay: the beads of Misty's row, the header back/logo bead and
      the feeling drops keep today's clear white 0.09 fill (icon-only, no text on them):
      give `GlassBead` its own `--bead-fill` token = the old value so the dark glass does
      not reach it. Record this exception in design-rules (Tokens) in one line, and that
      button unification (ow-07) copies rim, hover and press from the bead while text
      buttons use the new dark glass.
- [ ] Update `.specify/design-rules.md`: States table values (fill, disabled 0.6), Tokens
      (`--glass-fill`, `--sheet-fill`, `--text-dim`, `--bead-fill`).
- [ ] Re-measure with the audit's `crawl.mjs` (390 and 1440) and append to `contrast.md` a
      section `## After ow-05` with the remaining fails grouped by view/selector; that list
      is ow-06's input. Checks: `npm run check`, `git diff --check`,
      `npx playwright test e2e/design.spec.ts e2e/settings-look.spec.ts`.

### Step 2 - Verify against the owner's words
- [ ] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900: `#/settings`,
      `#/help`, `#/articles`, `#/people`, a sheet (filter), the journal: read text with
      `browser_snapshot`; screenshots to `.playwright-mcp/ow-05/`; a sonnet subagent says
      in text whether any text is hard to read and whether the dock beads and the five
      emotion drops look as before (compare with `.playwright-mcp/contrast/shot-390-*.png`).
      Done only when the touched surfaces are readable and the dock/emotions unchanged.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Dropped - 2026-12-18

Superseded by the owner's theme decision (`.specify/themes.md`): "tiež si neviem celkom
predstaviť to tmavšie pozadie.. spravme teda aj svetlú / tmavú tému". The dark-glass fix is
replaced by `th-01`..`th-05` (light default, dark, high contrast).
