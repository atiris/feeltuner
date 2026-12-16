# 51 - Background answers the phone's tilt

Spec: `.specify/home-and-records.md` (Tilt).

Depends on: 50-home-centred.md
Touches: `src/gfx/backdrop.ts`, `src/gfx/shaders/backdrop.frag.glsl`,
`src/gfx/static-stage.ts`, new `src/app/tilt.svelte.ts` (+ pure math test),
`src/app/HomeCity.svelte`, `src/app/LookSettings.svelte`, locales.

### Step 1 - Sheen and parallax
- [x] `tilt.svelte.ts`: `deviceorientation` (beta, gamma) -> a damped vector in
      [-1, 1]^2 relative to the pose at start (re-centres slowly, ~4 s, so holding the
      phone at any angle is neutral). Desktop: pointer position, 30% of the effect.
      iOS (`DeviceOrientationEvent.requestPermission` exists): only after the Look
      setting "Answer the tilt" is turned on (the tap asks permission); elsewhere on by
      default with the same switch to turn off. Off with reduced motion, the still
      tier, and when the tab is hidden.
- [x] Backdrop shader: a soft, wide light sheen (low alpha, warm white) whose position
      follows the vector; the static stage moves a CSS radial gradient the same way.
      Rendering still pauses when nothing moves (a change below 0.002 is no movement).
- [x] `HomeCity` shifts by at most 6 px against the tilt (parallax).
- [x] Check: unit test of the damping/re-centre math; Playwright MCP at 390x844 with a
      dispatched `deviceorientation` event: sheen moves, no console errors; judge the
      look with screenshots at two tilts (subagent).

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.

## Done - 2026-12-16
Shipped: `tilt-math.ts` (+ test), `tilt.svelte.ts`, sheen in the backdrop shader and the static stage, 6 px parallax of the city label, lights and pool, the Look switch "Answer the tilt".
Decisions: iOS is detected by user agent (Chromium defines `requestPermission` too but grants at once); the switch is off by default only there. Calm motion and reduced motion rest the tilt (no sheen on the still tier); the static tier of a device without WebGL still shows the sheen. Verified with Playwright at 390x844: dispatched `deviceorientation` moves the sheen and the city, 0 console errors.
Left out: none.
