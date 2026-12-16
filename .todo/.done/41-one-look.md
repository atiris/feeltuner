# 41 - One look: clear backdrop B, Misty A, menu B; variants mode ends

Owner chose: background like B "sunny glass" but with no drops at all, a clear
surface that changes gently over time; Misty A; menu B (vertical cascade). The variant
picker is no longer needed. The liquid field (mixing feelings) stays: plan 44 uses it.

Touches: `src/gfx/` (looks, backdrop, glass*, stage, static-stage, shaders, tiers),
`src/app/` (variants*, VariantPicker, Dock, dock-math, routes, App, Settings, CanvasLayer,
stage.svelte.ts, HomeDrops/Home if they spawn tap drops), `e2e/variants.spec.ts`,
`.specify/liquid-interaction.md`.

### Step 1 - Remove variants and the glass drops [opus]
- [x] Drop the variant machinery: `variants.svelte.ts`, `VariantPicker.svelte`, route
      `variants`, the Settings link, `ft-variants`, `e2e/variants.spec.ts`, their texts.
      `looks.ts` keeps one parameter set (or is folded into its users); no A/B/C types.
- [x] Backdrop = B's warm light backdrop without drops. Remove the glass droplet
      engine (glass.ts, glass-pass, glass shader, tests) and the faint tap drops on
      the home surface if nothing else needs them; all tiers show the clear backdrop
      (owner: low quality must show no drops).
- [x] The backdrop drifts slowly: hue and lightness of its gradient stops wander within
      a small range (period 60-120 s, no visible motion at a glance, paused under
      reduced motion and on the static tier). Must stay cheap: uniforms only.
- [x] Misty keeps look A. Menu keeps only B's cascade layout (`menuLayout` without the
      zig-zag and C branches; unit test kept for B: 44 px targets, 64 px spacing, on
      screen at 360x640/390x844/1440x900 both sides).
- [x] `.specify/liquid-interaction.md`: backdrop and menu sentences match.
- [x] Check: `npm run check`, `npm test`, Playwright MCP at 390x844 and 1440x900, screenshots
      into `.e2e/look/` judged by a subagent (clear, calm, no drops).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Progress
- Step 1 decisions: `looks.ts` folded into `backdrop.ts` (B's ink and field values as
  constants). Misty A was the identity look, so `uLook` and the B/C shader branches and
  the face's B/C CSS (blush, small eyes) are gone. The wander is computed on the CPU per
  frame (6 OKLCH stops, periods 67-113 s, hue +-8 deg, L +-0.03, ink +-0.015) and sent
  as uniforms; it advances only while the loop draws and not under reduced motion; the
  static tier draws the resting colors. The tap's lasting drop (`spill(keep)`, `dry`,
  `evaporate`) is removed: a tap on the pond now splashes like elsewhere. The clear
  water pools of an empty home/first run stay: they are the liquid field, not
  background drops. `menuLayout(side, scales, center, top)` is B only; `Bud.depth` and
  `budPositions` (the A arc) are gone, the label test uses the cascade.
- Check: `npm run check` 0 errors, `npm test` 238 passed; Playwright at 390x844
  (high, low, static, menu) and 1440x900 (menu), screenshots in `.e2e/look/`.
- Screenshot judge (subagent, sonnet): background clear on all tiers; the beads it saw
  are the home pond's clear-water pools (drifting down over time), kept on purpose.
  It also flagged the open menu covering the home feeling drops on a phone: the B
  cascade as chosen, left for plan 43 (backlog P2).

## Done - 2026-12-16
Shipped: one look. The variant picker, `looks.ts`, the glass droplet engine (CPU, pass,
shader, tests) and the tap's lasting drop are gone. The backdrop is B's warm surface on
every tier, with a slow hue/lightness wander (uniforms only, still under reduced motion
and on the static tier). Misty is A (no look uniform). The menu is B's cascade only.
Finish: check, 238 unit tests, build, 86 e2e, diff check all green. Skipped tests (for
plan 17): no unit test of `backdropColors`' wander range. Left out: the open menu
covering the home feeling drops on a phone (backlog P2, for plan 43).
