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
- [ ] Prototype on one bead and one drop, pick the technique, then roll out.
- [ ] `magnetic.ts` and its traces removed; unit test.
- [ ] Playwright MCP 1440x900: hover near a drop and a bead - rim bulges, centre still,
      neighbours' boxes unchanged; 390x844 touch: nothing.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
