# 34 - Natural water on glass, no sparkle

Owner's feedback, desktop: (1) a sparkly light element sits on the left of the page
background and seems mirrored inside Misty (the dock drop) top-left, where it looks
odd behind his eyes; it must go. (2) The background drops look artificial: they all
move at once and periodically. Target feel: water on glass as in
https://tympanus.net/Development/RainEffect/#slide-1 (natural shapes, refraction,
size variety), with a gentle pull downward, but a bright summer day, never sad rain.
(3) A tap on empty space leaves a drop: keep it, but it evaporates much slower and can
be dragged, played with and merged with other drops.

Touches: `src/gfx/shaders/backdrop.frag.glsl`, `src/gfx/shaders/drop.frag.glsl`,
`src/gfx/shaders/field.frag.glsl`, `src/gfx/field.ts`, `src/gfx/backdrop.ts`,
`src/gfx/static-stage.ts`, `src/app/Pond.svelte`, `.specify/liquid-interaction.md`.

### Step 1 - Find and remove the sparkle; Misty's highlight [opus]
- [x] Find the element by looking: Playwright MCP 1440x900 and 390x844, screenshots in
      `.e2e/` judged by a subagent. Candidates: the backdrop's bokeh lights
      (`backdrop.frag.glsl`) refracted by the drop, the drop's specular highlight.
      Remove it from the background; Misty keeps a soft, natural glass highlight that
      never sits behind or touches his eyes (move/shape it so eyes read clean).
      Done: the sparkle was the backdrop's 30 bokeh discs (the lens gain 1.9 made them
      glints inside Misty); removed. Misty's window highlight and the pin-point specular
      both sat at q ~ (-0.3, 0.4), on the left eye: now a soft crescent at (-0.4, 0.68)
      along the rim and a specular with its own steeper half vector (lands at r ~ 0.75);
      the static tier's highlight moved the same way. Judged by reading the two small
      screenshots directly (cheaper than a subagent for two crops).
### Step 2 - Water on glass [opus]
- [ ] Background droplets: irregular round-ish shapes with size variety (many tiny,
      few large), refraction of the backdrop, a light rim; each drop has its own state:
      most rest, now and then one grows, slides down a short way with a little wobble and
      may merge with one below, leaving no sad streaks. Independent random timers, no
      shared period. Bright, warm light; keep the backdrop palette.
- [ ] Tap drops: evaporate over about 60 s instead of seconds, can be grabbed, flicked
      and merged like pond pools (reuse `Pond` grab logic on the field balls).
- [ ] Budget: `high` tier stays at 60 fps on desktop and a mid phone; `low` halves the
      droplet count; `static` shows still drops. Rendering still pauses when idle (the
      slow slides may wake it every few seconds only).
- [ ] Spec: update the rain-on-glass line in `.specify/liquid-interaction.md` (gentle
      gravity, bright, aperiodic; tap drops playable).
- [ ] Checks: `npm run check`, `src/gfx` unit tests, Playwright MCP both viewports,
      a performance trace on 390x844 with 4x CPU throttle (no long tasks from the field).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
