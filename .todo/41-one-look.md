# 41 - One look: clear backdrop B, Misty A, menu B; variants mode ends

Owner chose: background like B "sunny glass" but with no drops at all, a clear
surface that changes gently over time; Misty A; menu B (vertical cascade). The variant
picker is no longer needed. The liquid field (mixing feelings) stays: plan 44 uses it.

Touches: `src/gfx/` (looks, backdrop, glass*, stage, static-stage, shaders, tiers),
`src/app/` (variants*, VariantPicker, Dock, dock-math, routes, App, Settings, CanvasLayer,
stage.svelte.ts, HomeDrops/Home if they spawn tap drops), `e2e/variants.spec.ts`,
`.specify/liquid-interaction.md`.

### Step 1 - Remove variants and the glass drops [opus]
- [ ] Drop the variant machinery: `variants.svelte.ts`, `VariantPicker.svelte`, route
      `variants`, the Settings link, `ft-variants`, `e2e/variants.spec.ts`, their texts.
      `looks.ts` keeps one parameter set (or is folded into its users); no A/B/C types.
- [ ] Backdrop = B's warm light backdrop without drops. Remove the glass droplet
      engine (glass.ts, glass-pass, glass shader, tests) and the faint tap drops on
      the home surface if nothing else needs them; all tiers show the clear backdrop
      (owner: low quality must show no drops).
- [ ] The backdrop drifts slowly: hue and lightness of its gradient stops wander within
      a small range (period 60-120 s, no visible motion at a glance, paused under
      reduced motion and on the static tier). Must stay cheap: uniforms only.
- [ ] Misty keeps look A. Menu keeps only B's cascade layout (`menuLayout` without the
      zig-zag and C branches; unit test kept for B: 44 px targets, 64 px spacing, on
      screen at 360x640/390x844/1440x900 both sides).
- [ ] `.specify/liquid-interaction.md`: backdrop and menu sentences match.
- [ ] Check: `npm run check`, `npm test`, Playwright MCP at 390x844 and 1440x900, screenshots
      into `.e2e/look/` judged by a subagent (clear, calm, no drops).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
