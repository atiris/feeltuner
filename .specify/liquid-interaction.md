# Liquid interaction and visuals

The visual bar is set by the owner's references; match their feel, never copy code
or assets verbatim (check each license before borrowing an idea's implementation):

- The background: a clear, sunny surface in warm light with soft color fields and
  nothing on it, no drops on any tier. It changes gently over time: the hue and
  lightness of its color stops wander a little over one to two minutes, never visible
  at a glance, and hold still with reduced motion and on the still tier. Its colours
  come from the theme (`themes.md`): light by default (a pale, sunny surface under dark
  text), an evening version in the dark theme, flatter fields in high contrast.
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
- Rests horizontally centred at the bottom, above the safe area. Drag anywhere; a
  release springs him back home with a wobble.
- Tap: Misty stays where he is, wobbles and grows his quick menu upwards: glass pills
  that rise out of him one after another like budding drops (`home-and-records.md`,
  Misty's quick menu); while a feeling is marked, the tap pours it instead. The menu is a
  glass bead in Misty's home row (`design-rules.md`) that wobbles on press. Opening, it
  stretches into a frosted drawer from the right in one ~300 ms liquid motion (a circle growing out of the drop;
  opacity only with reduced motion); a swipe right carries the drawer along and closes it.
- Home beads: search, filter (left), help and menu (right) are colourless glass beads
  in Misty's row, sized and spaced by `design-rules.md`.
- Composer: the drop springs, full size, to the talk position (centred, laid out
  from the bottom up: back, cancel and confirm where Misty's home row sits, the record
  types above them, Misty above those; `design-rules.md` Footer band) and back home on
  close; the view behind fades and the field's own
  pools are veiled. His speech bubble (at most three lines) sits right above him.
  Every drop of a layer is a field pool spilled from the marked drop and drained back
  into Misty when the layer changes, so unfolding reads as liquid budding, not
  buttons appearing. Choices rest in rows above the bubble (at most 720 px wide on
  desktop, labels never cover another drop); each choice is a 56 px drop and the
  marked drop (56 px, growing with its poured strength up to 72 px) sits in the
  middle of the first row (owner, 2026-12-18: "tlačidlá / krúžky emócií ktoré sa
  klikajú by mali byť dostatočne veľké"; the earlier 26 px pools were too small to hit).
  The first layer holds the eight basic feelings and "Body and needs"; tap and second
  tap work as on home (`home-and-records.md`, Drill-down). The quick mixer at the top shows the poured
  feelings as overlapping drops on a pool whose colour is mixed in OKLab. The record
  type beads and then back, cancel and confirm are colourless glass beads in rows
  below him; every target is a 48 px bead (`design-rules.md`). Pouring flows the marked pool into
  Misty, where up to three poured colours keep swirling as small streams.
- Kids mode: eyes that follow the pointer and a mouth whose shape follows the mood.
- The drop is Misty, an empathetic friend and explorer of emotions. On a fresh
  device he arrives as liquid: several clear droplets spread over the screen drift
  to the center and merge into him in about two seconds. On the still tier or with
  reduced motion he simply appears in the middle. After his hello he glides to
  his place at the bottom centre by himself.

## Soap-bubble hover

Buttons and the feeling drops never move as a whole. When a mouse pointer comes near,
only their **rim stretches toward it**, like a soap bubble toward a soapy finger, and
when the pointer leaves the rim lets go and snaps back with one soft wobble (owner,
2026-12-17; it replaces the earlier magnetic lean of the whole control). Each control
has its own reach and spring, so nothing moves in lockstep. The rim's look and feel as
tuned on the beads in Misty's row stays as it is (owner, 2026-12-18: "#37 nemeň").
It applies to **every button**, not only the beads in Misty's row (owner, 2026-12-17:
"takto bude reagovať aj každá emócia aj každé tlačidlo"; 2026-12-18: all buttons get
"totožné okraje, totožný hover efekt, totožné správanie" as the bottom row): glass
beads, pills, chips, segments and PIN keys; a pill's rim stretches from its nearest
edge. WHY: the liquid answers the hand, and a surface that pulls is liquid, while a
button that slides is not; one behaviour everywhere is learned once. Only with a fine
hovering pointer, never on touch, with reduced motion or on the static tier; Misty has
his own physics, and nothing shifts the layout.

## The liquid field

- Emotion pools are metaballs (screen-space SDF blend) with per-ball color; colors mix
  where they meet (mix in a perceptual space such as OKLab, not RGB).
- Simple particle dynamics (attraction to targets, soft repulsion, damping) on the CPU
  for at most ~64 balls; the shader only draws.
- A tap on empty space does nothing: no splash, no drop appears anywhere, and no
  decorative drop on a page can be dragged (owner, 2026-12-17). Saving an entry pours the result into the
  journal drop with a short fluid swirl.

## Performance tiers

Detected on start (WebGL2 support, device memory, hardware concurrency, a 30-frame
timing probe), always automatic; the only setting is "Less motion", which selects the
still tier:

- `high`: full refraction, metaballs, fluid swirl at device pixel ratio up to 2.
- `low`: half-resolution render target, no fluid swirl, fewer balls.
- `static`: no WebGL or `prefers-reduced-motion`: Canvas2D / CSS gradients with soft
  blob shapes and short opacity transitions; every feature still works.

Rendering pauses when the tab is hidden and when nothing moves.

## Mobile first

Designed at 390x844 first, then 360x740, then desktop 1440x900. Touch targets at least
48 px (a feeling drop's hit area: `design-rules.md`, Feeling drop), one-handed reach for primary actions, safe-area insets, no hover-only behavior,
`touch-action` tuned so dragging never scrolls the page.
