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
- [x] Wiring, background droplets, tap drops: `glass` lives next to `field` in
      `stage.svelte.ts`; `glassCount` (high 40, low/static 20), `glassClock` in stage.ts;
      GL frame fits/steps the glass, evaporates by wall-clock, busy while `glass.active`,
      asleep it wakes at `min(glass.nextIn, drying ? 1 s : inf)`. Field pass always runs;
      `uGlass[40]` packs stretch+seed in w; lens = flipped, wider backdrop view.
      Owner live feedback (2026-12-16): background drops must be unobtrusive -> glass
      drops blend at 55 % with a soft band/rim/caustic/specular; tap drops and clear pond
      water were as strong as feelings -> `Ball.faint` (tap drop, splash, split children,
      `PondPool.faint` on CLEAR_DROPS), passed as negated OKLab L, drawn at 30 %
      opacity; a tap drop appeared big and shrank at once -> with `keep` no splash, the
      drop appears at 12 px and slips a radius down; clear drops move only down (mostly
      straight, slight wander) on own 3-12 s timers and condense again at the pond top.
      Found: Home proxies `pools` (`$state`), so `pools === CLEAR_DROPS` never held and
      the old drift never ran on Home; now a flag. Static draws still faint drops.
- [x] Budget (regression found): e2e `dock` and `field` time out under 4 workers on
      headless software GL (they pass alone; pass with the glass stashed) - the 40-drop
      loop per pixel is too dear there. Fix: a glass map pass (`src/gfx/glass-pass.ts`)
      renders the loop into a cached RGBA8 target only when the glass changed (active,
      resize, count, context restore): rg = lens offset / reach, b = signed light (band,
      rim, caustic, specular), a = coverage * 0.55; the field shader then reads one
      texel and samples `backAt(frag + offset)`. Then `high` 60 fps desktop and mid
      phone, `low` half the drops, idle still sleeps. Measured before the fix: 390x844
      with 4x CPU throttle, median frame 6.1 ms, no long tasks (GPU browser).
      Done: the map is full canvas size (one texel per field pixel, no filtering
      blur); it redraws when the packed drop uniforms or the size differ from the last
      draw (no glass API needed, covers count, fit, slides; a restored context builds a
      fresh pass). Overlapping drops: the texel keeps the one that covers most (they
      merge soon anyway). Reach GLASS_REACH 200 CSS px (largest offset ~190 at the
      biggest stretched drop); the light is one signed scalar with one warm tint, so
      the white specular is now warm-white. dock + field + drop + home e2e pass with
      4 workers (10/10, 44 s).
- [x] Spec: rain-on-glass line in `.specify/liquid-interaction.md` updated.
- [x] Checks: `npm run check`, `src/gfx` unit tests, Playwright MCP both viewports,
      a performance trace on 390x844 with 4x CPU throttle (no long tasks from the field).
      Done: both viewports render the glass drops as before, no console errors; 4x
      throttle at 390x844 with three taps: median frame 6.1 ms, p95 6.2 ms, no long tasks.
- [x] Owner live feedback (2026-12-16): drops must join from further away, at first
      real contact. `inContact(d, ra, rb)` in `field.ts`: d < ra + rb - 0.1 * min(r)
      (overlap of a tenth of the smaller radius = contact chord ~40 % of its width, the
      owner's figure); used by `Field.release`, Sandbox's blend target and the glass
      slide (was 0.75 / 0.75 / 0.85 of the radii sum). Unit test for the boundary.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: the bokeh sparkle removed and Misty's highlight kept off his eyes; the `Glass`
engine (water on glass, own timers, slides, swallows, condenses) drawn through a
cached glass map pass; tap drops that stay, dry by wall-clock over a minute and join
only other tap drops; faint tap and clear pond water; clear drops drift downward on
their own timers; drops join at first real contact (owner feedback). Verified: check,
237 unit tests, build, full e2e 74/74 (one run), 4x throttled frames 6.1 ms median.
Skipped tests for plan 17: no unit test for `GlassPass` change detection (GL only),
no e2e for dragging and merging tap drops. Found: e2e is flaky under 4 workers (a
different 2-3 tests time out per full run, each passes alone) - in BACKLOG.md.
