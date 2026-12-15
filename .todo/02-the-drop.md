# 02 The Drop (WebGL core)

Depends on: 01-foundation.md
Read: `.specify/liquid-interaction.md` (The Drop, Performance tiers). Study the
reference pages for the look only (RainEffect, soju22 pen); write original code.

## Goal
The signature visual: a beautiful, round, refractive water droplet that the owner
immediately likes, plus the WebGL foundation every liquid effect reuses.

### Step 1 - Renderer, tiers and the drop shader [opus]
- [ ] `src/gfx/gl.ts`: WebGL2 context on the shell canvas, DPR-aware resize, render
      loop that sleeps when idle or hidden, shader compile helpers with readable
      errors, fullscreen-triangle pass, framebuffer helpers.
- [ ] `src/gfx/tiers.ts`: tier detection (`high` / `low` / `static`) per spec with a
      30-frame probe; setting override; `static` when WebGL2 fails or reduced motion.
- [ ] Background layer: a slowly drifting abstract backdrop (soft blurred color fields
      of the family hues on ink) rendered to a texture, so the drop has something to
      refract.
- [ ] `src/gfx/drop.ts` + shader: round droplet SDF (slightly flattened, no gravity
      tail), refraction of the backdrop via a normal from the SDF height field, fresnel
      rim, sharp specular highlight + soft secondary highlight, inner caustic glow,
      contact shadow, mood tint uniform (subtle, the drop must stay clear water).
- [ ] Spring model (`src/gfx/spring.ts`, unit tested): squash on press, jelly wobble
      after release, lean toward a pointer within ~160 px on desktop, breathing whose
      rate follows an `arousal` uniform.
- [ ] Static tier: a CSS/Canvas2D drop (radial gradients, highlight) that looks
      intentional, not broken.
- [ ] Dev route `#/lab`: the drop on the backdrop with sliders (size, tint, refraction,
      wobble, arousal, tier) so the owner can tune it; chosen values become defaults
      in `src/gfx/drop-params.ts`.

## Finish
`npm run check`, `npm test`, `npm run build`. With the Playwright MCP capture the lab
at 390x844 and 1440x900 for `high` and `static` into `.e2e/`; a Sonnet subagent judges
the screenshots against "round, clear, refractive, natural edge, no gravity sag" and
fixes are made until it passes. Report fps from the in-app counter on desktop.
