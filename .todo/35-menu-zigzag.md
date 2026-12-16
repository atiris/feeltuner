# 35 - A looser, liquid menu

Owner's feedback: the radial menu that buds off Misty (the dock drop) is too regular.
Make it a zig-zag, irregular layout, items further apart so they are easier to hit,
and, if it stays cheap on phones, items that softly blend into each other as they bud
out, like drops mixing.

Touches: `src/app/Dock.svelte`, `src/app/dock-math.ts`, `src/app/dock-math.test.ts`,
`src/gfx/field.ts` (only if the blend uses field balls), `.specify/liquid-interaction.md`.

### Step 1 - Zig-zag layout and blending buds
- [ ] `dock-math.ts`: positions on two staggered arcs (alternating inner/outer radius)
      with a small fixed per-item jitter (seeded by item index, stable between opens),
      mirrored for the left side; centers at least 64 px apart, every item fully on
      screen at 360x740 and 1440x900. Unit tests for spacing and on-screen bounds.
- [ ] Budding: items leave Misty one after another (40-60 ms stagger) along a slight
      curve; while close they are joined by liquid necks (field metaballs on `high`,
      plain CSS scale/opacity on `low`/`static`). No extra cost while the menu is idle.
- [ ] Hit targets stay at least 44 px; keyboard order unchanged.
- [ ] Spec line in `.specify/liquid-interaction.md` (menu: zig-zag, buds blend).
- [ ] Checks: `npm run check`, `dock-math` tests, dock e2e, Playwright MCP both viewports,
      both sides.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
