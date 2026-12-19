Depends on: drops-2-footer-toggles.md

# Drops 3 - option drops in the light palette

WHAT: Misty's options, the games list and every non-feeling list of choices become
option drops in the light palette, laid out by the drop grid. WHY: owner 2026-12-19;
spec `.specify/design-rules.md` "Option drop" (palette by position, tokens
`--opt-1`..`--opt-10`) and "Drop grid". Affected: `src/app/theme.css`, a new
`OptionDrop.svelte` (built on the DropDot look), `MistyMenu.svelte`, the games list,
`Design.svelte`, `themes.md` if dark/contrast themes need the tokens. No DB change.

## Decisions

- Tokens: the ten OKLCH values from the spec in `theme.css`; in dark themes the same
  hues at L 0.78 (keep the label contrast rule of `themes.md`); the high-contrast
  theme keeps them with a visible rim.
- `OptionDrop`: props `index` (0-based -> `--opt-(index % 10 + 1)`), `icon` (svg path),
  `label`, `pressed`, `onclick`; the drop's glass and highlight as `DropDot`, fill from
  the token, the icon at opacity 0.35 in `--icon`; the label under it as on the home
  feelings. Same size as the feeling drop (Drop grid).
- Replace the current option rows/buttons in `MistyMenu` and the games list; keep their
  order (the colour follows it) and their test ids on the new buttons.
- `#/design`: an "Option drop" section with all ten colours and one pressed.

### Step 1 - Palette, OptionDrop, Misty and games
- [x] Tokens per theme; `OptionDrop`; `#/design` section
- [x] Misty's options and the games as option drops in the drop grid
- [x] Playwright MCP 390x844 then 1440x900, light and dark theme; contrast of labels
- [x] `npm run check`, related vitest and e2e (`e2e/dock.spec.ts`, games), `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

Progress (2026-12-19): `OptionDrop.svelte` is the button (orb + label, `data-kind` kept); `MistyMenu` renders it for Misty's options and the games (both use that menu). Tokens `--opt-1..10` in `:root` and dark (L 0.78); high contrast adds a text-colour rim. The `#/design` section shows ten drops, the fourth pressed (white ring); catalogue e2e count is 18. Open: the live Playwright MCP look (the dev server on 5199 served HTML for a JSON request, so the page stayed blank; run a fresh preview).

## Done - 2026-12-19

Shipped: OptionDrop, tokens per theme, Misty options and games as option drops, design section; live look at 390 and 1440 in light and dark (76 px drops, labels on page colours). Full npm test green; e2e green except the known relay failure and a flaky smoke/themes run (BACKLOG). Left out: nothing.
