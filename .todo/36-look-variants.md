# 36 - Look variants and a picker for the owner

Depends on: 34-natural-water.md, 35-menu-zigzag.md, 31-misty-intro.md

The owner chooses the look by clicking, not by describing. Besides the current look
(variant A, from plans 34, 35, 31) build two clearly different alternatives (B, C) for
each of three areas, switchable live, and a picker that turns the owner's choice into
one instruction to paste to Claude.

Touches: `src/gfx/` (backdrop, drop shaders), `src/app/Dock.svelte`, `src/app/dock-math.ts`,
a new `src/app/Variants.svelte` and `src/app/variants.svelte.ts`, `src/app/routes.ts`,
`src/app/App.svelte`. No DB change: the choice lives in `localStorage` (`ft-variants`).

### Step 1 - Variants [opus]
- [ ] Background: B "sunny glass" - fewer, larger, very clear drops on a lighter warm
      backdrop, almost no motion; C "dew" - dense tiny beads with occasional merges,
      cooler morning light. Both keep the gentle downward pull, never rain-like.
- [ ] Misty: B - more transparent glass with a thin bright rim and a soft inner glow,
      eyes small and dark; C - a rounder, slightly more opaque gel drop with a tinted
      core, larger friendly eyes and a soft blush. Both keep his highlight clear of the eyes.
- [ ] Menu: B - a loose vertical cascade of drops up the screen edge above Misty;
      C - a scatter of items floating at different depths (size and blur) around
      a curve, settling with a wobble. Both keep 44 px targets and 64 px spacing.
- [ ] Each variant is a parameter set or a small branch, not a fork of whole components.
### Step 2 - The picker
- [ ] Route `#/variants`, not in the menu, linked from Settings > About only when
      `ft-variants` exists or the URL has `?variants`. Per area: A / B / C buttons that
      switch live (the view behind stays visible), plus "Keep going with more variants"
      or "I am happy with this" per area.
- [ ] A "Copy instruction" button copies one Slovak line, e.g. `Varianty: pozadie B
      (spokojný), Misty A (ďalšie varianty), menu C (spokojný)`, and shows it as text
      to select by hand when the clipboard is blocked.
- [ ] Checks: `npm run check`, one e2e (switch each area, copy text), Playwright MCP
      at 1440x900 and 390x844, screenshots of each variant into `.e2e/variants/`.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
In `## Done`: the exact steps for the owner (open https://feeltuner.com/?variants#/variants).
