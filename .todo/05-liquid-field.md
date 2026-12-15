# 05 Liquid field (metaballs, mixing, spill)

Depends on: 02-the-drop.md
Read: `.specify/liquid-interaction.md` (The liquid field, Performance tiers); look at
the metaball and fluid references for feel only.

## Goal
The living medium of the app: colored liquid pools that attract, merge, split and mix
colors, plus the spill and swirl moments.

### Step 1 - Field engine and shader [opus]
- [ ] `src/gfx/field.ts`: CPU particle sim (max 64 balls; position, velocity, radius,
      OKLab color, target), attraction to targets, soft repulsion, damping, merge when
      two balls are told to join (volume preserved), split into n children; pure and
      unit tested in `src/gfx/field.test.ts`.
- [ ] Field shader: metaball SDF blend with smooth-min, color = weighted OKLab mix of
      nearby balls converted to sRGB, the same refraction / rim / highlight language as
      the Drop so pools read as the same water, subtle surface shimmer.
- [ ] Spill: tapping empty space emits a ripple ring + a few droplets that rejoin; on
      `high` a short fluid swirl (lightweight dye advection at low resolution) for
      big moments (save, merge), skipped on `low`, a CSS ripple on `static`.
- [ ] Static tier: Canvas2D blurred blobs with `globalCompositeOperation` mixing and
      a contrast filter for gooey edges.
- [ ] `#/lab` gets a field playground: add pools of chosen families, drag them, merge
      two, split one, trigger spill and swirl.

## Finish
`npm run check`, `npm test`, `npm run build`. Playwright MCP at 390x844: drag and merge
two pools in the lab, screenshots to `.e2e/`, a Sonnet subagent judges organic edges and
color mixing (no muddy brown, no hard seams); measure fps on desktop and with 4x CPU
throttling via CDP; `low` tier must stay above 45 fps on throttled desktop.
