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
- [x] Engines (pure, tested): `src/gfx/glass.ts` `Glass` - MAX_GLASS 40 drops in CSS px,
      y down, sizes R_MIN + span * u^3 (many tiny, few large); each resting drop has its
      own exponential timer (mean SLIDE_EVERY 4.5 s x count, so about one slide every
      4.5 s on the whole glass), swells 18 % for 0.7 s, slides 2-7 radii down with an
      x wobble, swallows any drop it meets (area adds, slides further), a swallowed or
      fallen-out drop condenses elsewhere over 2.5 s; `step(t, dt)` takes the absolute
      clock so timers run on while the stage sleeps; `nextIn(t)` says when to wake;
      `glassStretch(d)` is the draw stretch; `setCount` for tiers. `Field`: `ripple()`
      split out of `spill()`; `spill(x, y, count, keep)` with `keep` leaves a 12 px drop
      (`dry` = DRY_LIFE 60 s, `r0`) and returns its id; `evaporate(seconds)` shrinks
      its area evenly by real time (call it from the stage with wall-clock elapsed, not
      the 0.1 s capped frame dt) and removes it; `drying` getter; `release()` joins a
      tap drop only with another tap drop (never waters a lasting pool down); merged
      tap drops keep the fresher time. `moving` ignores drying, so evaporation does not
      keep the loop busy.
- [ ] Wiring (decided, not built): `export const glass = new Glass()` next to `field` in
      `src/app/stage.svelte.ts`, passed to both stages. GL stage: `glass.fit(cssW, cssH,
      now/1000)`, `glass.step(now/1000, dt)`, `field.evaporate(wall-clock elapsed)`,
      `bigMoment` on low uses `field.ripple`, `retier` calls `glass.setCount(glassCount(
      tier))` (`glassCount` in stage.ts: low = MAX_GLASS / 2); frame is `busy` while
      `glass.active`; when it would go `idle`, a timeout wakes the loop at
      `min(glass.nextIn, field.drying ? 1 s : inf)`. Field pass always runs (glass is
      never empty) and draws the glass drops first (under the pools): uniform
      `uGlass[40]` vec4 (x, y, r canvas px y up, w = floor(stretch*100) + seed*0.99 -
      packed because WebGL2 only guarantees 224 fragment vec4s: 64+64+8+40 fits);
      outline r(angle) = 1 + 0.06 sin(2a+seed) + 0.04 sin(3a+seed'), heavier bottom,
      stretched by slide speed; inside a flipped, widened view of the backdrop, a bit
      lighter and warm; a dark inner edge band, a warm light rim on the upper left, a
      soft caustic low inside; specular only on drops above ~8 px and dim (the owner
      disliked sparkle). Static stage: `glass.fit` then still drops as radial gradients.
      `Stage.spill(x, y, keep?)` returns `number | null` (static: null, CSS ripple);
      only `Pond` passes `keep` and pushes the id into its `ids` (so the drop is
      grabbable and drained on unmount; other spill callers - City, Lab, Sandbox,
      Tune - keep the short splash so foreign balls never enter their pools). Pond's
      CLEAR_DROPS: drop the shared 2.6 s `setInterval` nudge; each drop drifts on its
      own random timeout (3-12 s, small, slightly downward).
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
