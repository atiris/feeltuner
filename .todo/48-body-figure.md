# 48 - A body figure worth looking at

Owner: the body figure looks terrible and needs something much better.

Parallel: yes
Touches: `src/app/BodyFigure.svelte`, `src/app/body-figure.ts`, `src/app/BodyMap.svelte`,
`src/domain/body.ts` (regions only if they change), `assets/` or `src/app/` SVG.

### Step 1 - Redesign the figure [opus]
- [ ] Look first: screenshot today's figure (front, back, kid) at 390x844 into
      `.e2e/body/before-*.png`.
- [ ] Draw a new SVG figure: a soft, gender-neutral, gently stylised silhouette with
      smooth curves (no stick or blocky limbs), proportions of a real adult, a calm
      standing pose, front and back. It reads as frosted glass on the backdrop: a light
      translucent fill, a fine bright rim, a faint inner shadow. Regions are invisible
      until hovered or marked; a marked region glows in the feeling's colour with a
      soft blurred edge, not a hard shape. Kid mode: Misty's rounder body with his face.
- [ ] Region ids and the tap targets stay (44 px minimum where small, e.g. hands and
      throat get larger invisible hit areas), so stored marks still map.
- [ ] Turning front/back: a short 3D-ish flip (scaleX through 0), reduced motion: a fade.
- [ ] Judge: screenshots after (`.e2e/body/after-*.png`), and a subagent compares before
      and after against the bar in `.specify/liquid-interaction.md` and answers in text;
      iterate until it is clearly better.
- [ ] Check: `npm run check`, body e2e if any, Playwright MCP at 390x844 and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.
