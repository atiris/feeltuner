# 05 Liquid field (metaballs, mixing, spill)

Depends on: 02-the-drop.md
Read: `.specify/liquid-interaction.md` (The liquid field, Performance tiers); look at
the metaball and fluid references for feel only.

## Goal
The living medium of the app: colored liquid pools that attract, merge, split and mix
colors, plus the spill and swirl moments.

### Step 1 - Field engine and shader [opus]
- [x] `src/gfx/field.ts`: CPU particle sim (max 64 balls; position, velocity, radius,
      OKLab color, target), attraction to targets, soft repulsion, damping, merge when
      two balls are told to join (volume preserved), split into n children; pure and
      unit tested in `src/gfx/field.test.ts`.
- [x] Field shader: metaball SDF blend with smooth-min, color = weighted OKLab mix of
      nearby balls converted to sRGB, the same refraction / rim / highlight language as
      the Drop so pools read as the same water, subtle surface shimmer.
- [x] Spill: tapping empty space emits a ripple ring + a few droplets that rejoin; on
      `high` a short fluid swirl (lightweight dye advection at low resolution) for
      big moments (save, merge), skipped on `low`, a CSS ripple on `static`.
- [x] Static tier: Canvas2D blurred blobs with `globalCompositeOperation` mixing and
      a contrast filter for gooey edges.
- [x] `#/lab` gets a field playground: add pools of chosen families, drag them, merge
      two, split one, trigger spill and swirl.

## Finish
`npm run check`, `npm test`, `npm run build`. Playwright MCP at 390x844: drag and merge
two pools in the lab, screenshots to `.e2e/`, a Sonnet subagent judges organic edges and
color mixing (no muddy brown, no hard seams); measure fps on desktop and with 4x CPU
throttling via CDP; `low` tier must stay above 45 fps on throttled desktop.

## Progress
- Step 1 done (2026-12-15). Decisions:
  - Color mix: `mixLab` (color.ts) averages OKLab and rescales a/b to the weighted
    chroma (capped 3x), so two hues meet vivid instead of muddy; only exact complements
    fade to gray. Shader and CPU use the same rule.
  - "Volume preserved" is area (r^2): pools are flat 2D puddles.
  - The `Field` lives in `stage.svelte.ts`, outside any stage, so a tier switch keeps
    the pools; the lab clears it on leave. Capacity 64 on high, 32 on low and static.
  - Pools are drawn in a field pass into a full-res scene target that the Drop then
    refracts; the pass is skipped when there are no balls, ripples or dye.
  - Swirl: analytic vortex + midpoint semi-Lagrangian dye advection at 1/4 res, no
    pressure solve; on `low` a big moment (merge, Swirl button) gives a ripple instead,
    on `static` a CSS ripple, so the moment still registers.
  - Static tier deviates from "blurred blobs + contrast filter": it samples the same
    smooth-min field on the CPU at 4 px cells (`sampleField`) and upscales with
    smoothing; colors match the GL tiers and it needs no `ctx.filter` (old Safari).
    The field settles at once there (no animation), spills are CSS ripples only.
  - A dragged pool ignores repulsion; dropped over another (centers < 0.75 of the
    radii sum) it joins it. Tap on empty space spills; the drop keeps priority.
  - e2e `e2e/field.spec.ts` drags one seeded pool onto another and expects 3 pools.
- Open: the Finish section (Playwright screenshots at 390x844 into `.e2e/`, Sonnet
  judge of edges and mixing, fps with 4x CPU throttling, `low` > 45 fps).

## Done - 2026-12-15
Shipped: step 1 (field engine, shader, spill and swirl, static tier, lab playground).
Finish verified: `npm run check`, `npm test` (36), `npm run build` green; Playwright at
390x844 in the lab: drag merged pools (e2e), merge button, spill click, swirl, no console
errors. fps on the desktop (165 Hz display) stayed 165 on `high` and `low`, also with
4x CPU throttling (the frame count is display-bound, so `low` > 45 fps holds with
margin; no low-end device was measured). Screenshots in `.e2e/field-*-390.png`. The
Sonnet judge: edges organic, mixed hues vivid (no brown), `low` reads as the same water;
it noted a pale desaturated teal after the merge button (calm + connection families) and
a thin rim sliver, put in the backlog. Skipped tests: none beyond the essential ones.
