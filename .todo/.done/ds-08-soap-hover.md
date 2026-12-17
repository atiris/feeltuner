# DS 08 - Soap-bubble hover replaces the magnetic lean

Owner, 2026-12-17: the hover over feelings and the beads by Misty is not right - the
"buttons" must not move as a whole; their rims should stretch toward a near cursor and
pull away from it like a soap bubble from a soapy finger. Spec:
`.specify/liquid-interaction.md` (Soap-bubble hover), `.specify/design-rules.md`.

Depends on: ds-07-scales.md

## Decisions
- Replaces `src/app/magnetic.ts` (and its test, its delegate in `App.svelte`, the
  `data-magnetic` opt-outs); no transform of the whole element remains.
- Targets: the beads in Misty's row and every feeling drop (home, finder, composer,
  `#/design`). Other controls stay still.
- The rim deforms toward the pointer within a reach of about 1.5x the radius: a bulge
  on the side facing the pointer (up to about 12 % of the radius, a narrow neck when
  near the edge), the far side unchanged; leaving the reach (or a fast exit) releases
  it with one damped wobble (~350 ms). Per control a stable random reach and spring.
- Technique is this session's call, measured: an SVG/CSS `clip-path: path()` or an SVG
  mask whose outline is a few control points around the circle pushed by a pure
  function, or the drop's own shader where the drop is drawn in WebGL. The glass bead
  highlight and the drop's gloss must follow the outline. One rAF loop for all active
  controls, idle when no pointer is near. Keep 60 fps with 12 drops on a mid laptop
  (Performance panel or `browser_evaluate` frame timing).
- Only `(hover: hover) and (pointer: fine)`; nothing on touch, with reduced motion or
  on the static tier. No layout change, hit areas unchanged.
- Pure `rimOffset(pointer, centre, radius, params)` with a unit test.
- Update the `#/design` catalogue (a hover demo).

### Step 1 - Rim deformation [opus]
- [x] Prototype on one bead and one drop, pick the technique, then roll out. Picked: an SVG
      `feDisplacementMap` filter per active DOM element (map = a direction flood masked by a
      radial spot on the rim), since a clip-path/mask can only cut and cannot paint past the
      circle; the warp moves the painted pixels, so the gloss, rim line, shadow and the blob
      border-radius all follow. Composer drops are field pools: the field shader gets up to 4
      "finger" balls smooth-unioned into the pool (no color of their own), which gives the
      neck for free; a pool only bulges outward (no dent on the back swing).
- [x] `magnetic.ts` and its traces removed; unit test (`src/app/rim.test.ts`). Targets opt in
      with `data-rim` (empty = half the box, a number = visual radius for QuickMixer's
      `::before` drop, `field` = the pool under it); `data-rim-hold` (the dragged marked drop)
      and disabled buttons stay still. All composer pools (areas, places too) get it: they
      are the same liquid drops. Spring 320*k, damping 0.35; fingers wake the stage only while
      shown.
- [x] Playwright MCP 1440x900: hover near a drop and a bead - rim bulges, centre still,
      neighbours' boxes unchanged; 390x844 touch: nothing. Seen: filter on, `#/design` figure
      boxes identical before/after, released after leaving; a forced field finger draws a
      necked bulge; touch context installs no host. Frame time while sweeping the drops: median
      6.1 ms, max 6.2 ms (165 Hz display); a 12-drop stress run was not done separately.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17

Shipped: `src/app/rim.ts` (pure `rimOffset` + one rAF loop, SVG displacement warp for DOM
drops and beads, field-shader fingers for composer pools), the `#/design` hover note, removal
of the magnetic lean. At 12 % of the radius the bulge is subtle on 40 px drops; `RIM_MAX` is the
one knob if the owner wants more. Tests skipped for plan 17: none beyond the unit test (no e2e,
hover is desktop-only visual). The full e2e run had one load flake (`day.spec.ts`), which
passes alone (already in the backlog as the e2e flake under 4 workers).
