# 48 - A body figure worth looking at

Owner: the body figure looks terrible and needs something much better.

Parallel: yes
Touches: `src/app/BodyFigure.svelte`, `src/app/body-figure.ts`, `src/app/BodyMap.svelte`,
`src/domain/body.ts` (regions only if they change), `assets/` or `src/app/` SVG.

### Step 1 - Redesign the figure [opus]
- [x] Look first: screenshot today's figure (front, back, kid) at 390x844 into
      `.e2e/body/before-*.png`. The runner forbids a browser here, so the figure SVG
      was rasterised with sharp (main checkout's node_modules via a junction) on the
      app's backdrop colours; librsvg has no oklch, so marked parts render black.
- [x] Draw a new SVG figure: a soft, gender-neutral, gently stylised silhouette with
      smooth curves (no stick or blocky limbs), proportions of a real adult, a calm
      standing pose, front and back. It reads as frosted glass on the backdrop: a light
      translucent fill, a fine bright rim, a faint inner shadow. Regions are invisible
      until hovered or marked; a marked region glows in the feeling's colour with a
      soft blurred edge, not a hard shape. Kid mode: Misty's rounder body with his face.
      Decisions: one mirrored cubic outline per figure (`mirrored()` in body-figure.ts);
      each region has a glow shape `d` (blurred, clipped to the body) and a separate
      invisible `hit`. `BodyFigure` is the single renderer; `BodyMap` lays its hit paths
      over it as `children`. Hover/focus shows the region at 0.3 fill in the feeling's
      hue. The back gets faint spine and shoulder-blade lines; Misty's face is on his
      front only. Unused `regionsOf` removed.
- [x] Region ids and the tap targets stay (44 px minimum where small, e.g. hands and
      throat get larger invisible hit areas), so stored marks still map. Hands 50 units
      (44 px at the map's 352 px height); throat 50x24 units and face 40x38 units: they
      sit between head and chest, so they reach sideways rather than overlap.
- [x] Turning front/back: a short 3D-ish flip (scaleX through 0), reduced motion: a fade.
      Web Animations on a wrapper, 2 x 140 ms.
- [x] Judge: `.e2e/body/after-*.png` (+ `hits-front.png` with hit areas). A sonnet
      subagent judged it clearly better; applied its notes (shorter tapered hands, wider
      feet and hips, thicker upper arms and neck, lower arms on Misty, smaller kid back
      glow, fainter spine, brighter glass, larger face/arm hits). Rejected: splitting the
      back glow (`back` is one region) and per-leg hit clipping (both legs are one region).
- [x] Check: `npm run check` (0 errors), `npm test` (243 passed), build OK.
      Pending (needs a browser, not allowed in this runner): `e2e/body.spec.ts` and the
      Playwright MCP look at 390x844 and 1440x900, including the flip and hover.

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: a frosted-glass adult figure (front/back) and a round Misty with his face,
soft clipped glows for marks, larger invisible hit areas, a scaleX flip (fade with
reduced motion), one renderer shared by the map, the journal thumbnail and stats.
Left for the checkpoint: the body e2e and the in-browser look at both sizes.
