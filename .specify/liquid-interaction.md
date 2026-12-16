# Liquid interaction and visuals

The visual bar is set by the owner's references; match their feel, never copy code
or assets verbatim (check each license before borrowing an idea's implementation):

- Rain on glass, refraction of the background:
  https://tympanus.net/Development/RainEffect/ (natural shapes, many tiny and few
  large drops, a gentle pull down: now and then one drop slides a short way and may
  merge, each on its own timer, never all at once; a bright summer day, never sad
  rain; unobtrusive, the page stays in front). A tap on empty space leaves a drop
  that dries over about a minute and can be dragged, flicked and merged meanwhile.
  Drops join at first real contact (the touching edge spans a good part of the
  smaller drop), not only when one lies almost on the other's center.
- The Drop itself: https://codepen.io/soju22/pen/myVWBGa (lightly tinted to stay visible)
- Merging and mixing: https://tympanus.net/Tutorials/InteractiveBubbleMetaballs/ ,
  https://codetap.org/project/water-droplets/live-preview ,
  attraction between points: https://codepen.io/z10n/pen/poxEgvG
- Fluid swirl for big moments (save, spill):
  https://paveldogreat.github.io/WebGL-Fluid-Simulation/
- Liquid toggle for settings: https://codepen.io/aaroniker/pen/LYGLoBE

## The Drop

- WebGL2 fragment shader: a round, slightly flattened droplet that refracts the
  page behind it, with fresnel rim, specular highlight and soft contact shadow; a
  thin tint of the mood color.
- Spring physics (mass, damping) for squash on tap, wobble after drag, lean toward a
  nearby cursor (desktop), idle breathing whose rhythm follows mood arousal.
- Docked bottom-right in the thumb zone (bottom-left for left-handed). Drag anywhere;
  release past the middle docks it on the other side and sets handedness.
- Tap: the drop opens a radial liquid menu (Tune, Quick log, Journal, City, Sandbox,
  Settings) whose items bud off the drop one after another as smaller droplets,
  blending into each other like mixing drops (the goo filter), in a loose zig-zag
  (two staggered arcs, small fixed jitter, at least 64 px apart) toward the screen
  center. Long-press: quick log of the last used feeling.
- Kids mode: eyes that follow the pointer and a mouth whose shape follows the mood.
- The drop is Misty, an empathetic friend and explorer of emotions. On a fresh
  device he arrives as liquid: several clear droplets spread over the screen drift
  to the center and merge into him in about two seconds. On the still tier or with
  reduced motion he simply appears in the middle. His home corners glow softly while
  he asks where to live.

## The liquid field

- Emotion pools are metaballs (screen-space SDF blend) with per-ball color; colors mix
  where they meet (mix in a perceptual space such as OKLab, not RGB).
- Simple particle dynamics (attraction to targets, soft repulsion, damping) on the CPU
  for at most ~64 balls; the shader only draws.
- Tap on empty space spills a splash; saving an entry pours the result into the
  journal drop with a short fluid swirl.

## Performance tiers

Detected on start (WebGL2 support, device memory, hardware concurrency, a 30-frame
timing probe) and overridable in settings:

- `high`: full refraction, metaballs, fluid swirl at device pixel ratio up to 2.
- `low`: half-resolution render target, no fluid swirl, fewer balls.
- `static`: no WebGL or `prefers-reduced-motion`: Canvas2D / CSS gradients with soft
  blob shapes and short opacity transitions; every feature still works.

Rendering pauses when the tab is hidden and when nothing moves.

## Mobile first

Designed at 390x844 first, then 360x740, then desktop 1440x900. Touch targets at least
44 px, one-handed reach for primary actions, safe-area insets, no hover-only behavior,
`touch-action` tuned so dragging never scrolls the page.
