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
- [x] Background: B "sunny glass" - fewer, larger, very clear drops on a lighter warm
      backdrop, almost no motion; C "dew" - dense tiny beads with occasional merges,
      cooler morning light. Both keep the gentle downward pull, never rain-like.
- [x] Misty: B - more transparent glass with a thin bright rim and a soft inner glow,
      eyes small and dark; C - a rounder, slightly more opaque gel drop with a tinted
      core, larger friendly eyes and a soft blush. Both keep his highlight clear of the eyes.
- [x] Menu: B - a loose vertical cascade of drops up the screen edge above Misty;
      C - a scatter of items floating at different depths (size and blur) around
      a curve, settling with a wobble. Both keep 44 px targets and 64 px spacing.
- [x] Each variant is a parameter set or a small branch, not a fork of whole components.
      Done: `src/gfx/looks.ts` holds the parameter sets (A = the old values exactly):
      `BACKGROUND_LOOKS` (backdrop ink/field OKLCH + `GlassLook`: density, size range and
      curve, slideEvery, run length, cover, light), `MISTY_LOOKS` (clear, rim, glow, core,
      round -> `uLook` in `drop.frag.glsl`, tint and flatten scaled in `drop.ts`).
      `Glass.setLook` lays the glass out afresh; GLASS_COUNT 40 is A's high-tier count,
      MAX_GLASS raised to 64 (shader capacity) for dew. `src/app/variants.svelte.ts`
      (`variants`, `chooseVariant`, key `ft-variants`) feeds `stageLooks()` ->
      `Stage.setLooks` (CanvasLayer effect) and Dock's `data-menu`/`data-misty`.
      Menu: `menuLayout(look, ...)` in dock-math (B columns up the edge, a new column
      inward on short screens, labels inward; C a relaxed scatter, depth -> scale
      0.96-1.2 and icon blur, CSS `scale` wobble); unit test: 44 px targets, 64 px
      spacing, on screen at 360x640/390x844/1440x900 both sides. Labels now place at
      their scaled size (a scaled bud pushed its label off screen). Misty's eyes and
      blush are the kids face's (only shown in kids mode; step 2 should show the face
      on `#/variants`). The static tier varies only the background (no WebGL drop).
      Checked at 390x844: `.e2e/variants/step1-B-390.png`, `step1-C-390.png`.
      e2e dock/drop/field fail 3-4 of 8 under 4 parallel workers on this machine
      also on the unchanged baseline (stash), pass alone: load, not this change.
### Step 2 - The picker
- [x] Route `#/variants`, not in the menu, linked from Settings > About only when
      `ft-variants` exists or the URL has `?variants`. Per area: A / B / C buttons that
      switch live (the view behind stays visible), plus "Keep going with more variants"
      or "I am happy with this" per area.
- [x] A "Copy instruction" button copies one Slovak line, e.g. `Varianty: pozadie B
      (spokojný), Misty A (ďalšie varianty), menu C (spokojný)`, and shows it as text
      to select by hand when the clipboard is blocked.
- [x] Checks: `npm run check`, one e2e (switch each area, copy text), Playwright MCP
      at 1440x900 and 390x844, screenshots of each variant into `.e2e/variants/`.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
In `## Done`: the exact steps for the owner (open https://feeltuner.com/?variants#/variants).

## Done - 2026-12-16
Step 2 shipped: route `variants` (component `VariantPicker.svelte`; `Variants.svelte` clashed
in case with `variants.svelte.ts` on Windows), A/B/C buttons per area switch live,
verdict buttons, "Copy instruction" plus a read-only text field as the clipboard fallback;
`variantInstruction` and `variantsUnlocked` live in `variants.svelte.ts` (unit + e2e
`e2e/variants.spec.ts`); the Settings > About link shows only when `ft-variants` exists
or the URL has `?variants`. Screenshots: `.e2e/variants/step2-*`. The picker page is
long on mobile and its card covers most of the backdrop; the dock and Misty change live.
Skipped (plan 17): more tests than the one e2e. Full e2e: 87 pass, `hint.spec` desktop
fails on the unchanged baseline too (backlog).

Owner steps: open https://feeltuner.com/?variants#/variants, switch A/B/C per area,
mark "more variants" or "happy", press "Copy instruction" and paste the line to Claude.
