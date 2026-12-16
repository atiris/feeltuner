# Liquid interaction and visuals

The visual bar is set by the owner's references; match their feel, never copy code
or assets verbatim (check each license before borrowing an idea's implementation):

- The background: a clear, sunny surface in warm light with soft color fields and
  nothing on it, no drops on any tier. It changes gently over time: the hue and
  lightness of its color stops wander a little over one to two minutes, never visible
  at a glance, and hold still with reduced motion and on the still tier.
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
- Tap: the drop opens the composer (`product.md` 3.). The menu is a
  separate 44 px three-line button in the top corner on the drop's side; its three
  items (profile, Journal, Sandbox) drop one after another in a vertical cascade
  below it, a round colored bud with a label beside it.
- Composer: the drop springs ~30% of the way to the centre and to 3/4 of its size;
  the view behind fades and the field's own pools are veiled. Every drop of a layer
  is a field pool spilled from the marked drop beside Misty and drained back into
  him when the layer changes, so unfolding reads as liquid budding, not buttons
  appearing. Choices rest on arcs toward the centre (labels never cover another
  drop); back, cancel and confirm are colourless glass beads on an arc toward his
  corner; every target is 44 px, 64 px apart. Pouring flows the marked pool into
  Misty, where up to three poured colours keep swirling as small streams.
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
