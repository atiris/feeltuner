# 18b Review and improve 1/5 - Liquid home and Drop

Depends on: 18-improve-1-logging.md
Read: `.specify/liquid-interaction.md`, `.specify/product.md` (principles),
`.research/improve-1.md` (audit rows "Drop refracts", "Home invites play").

## Goal
The liquid part of round 1's focus backlog, one visual unit judged in `#/lab` and on
home at 390x844, then 1440x900. Rules of plan 18 hold: nothing goes to `BACKLOG.md`;
each entry below is fixed here and its `BACKLOG.md` line deleted in the same commit.
A change that makes the liquid feel worse is a regression: compare screenshots
before and after (a subagent judges them in text).

Decisions taken in plan 18 step 1: these three entries form one unit because they
all change the field and Drop shaders and the home stage; splitting them would judge
the look three times.

### Step 1 - Brighter field, livelier home [opus]
- [x] Owner P1: brighter, more positive background and field; dock drop smaller;
      home shows a few quick-add feeling drops (the profile's usual, `suggestConcepts`)
      without opening the menu - tap one: the rest shift aside and new options appear
      (body, area, done), the log path of `QuickLog.svelte` reused, not duplicated;
      every drop (field, dock, menu, result drops) gets slight random size and shape
      variation, stable per drop.
- [x] One e2e: quick-add from home logs an entry and undo removes it (`e2e/home.spec.ts`).

Decisions (step 1):
- Stays a dark theme: ink lifted from L 0.15 to 0.22 and moved to a violet-indigo
  (`oklch(0.22 0.045 280)`, PWA theme `#17182f`), backdrop color fields from L 0.42 to
  0.58. A light theme would break every card and chip contrast built on ink.
- Dock drop radius 64 -> 50 (`DROP_DEFAULTS`).
- The save, the dock tint, the pour and the undo toast moved to `src/app/quick-log.ts`
  (`logFeeling`), and the body + area steps to `AfterLog.svelte`; `QuickLog` and the new
  `HomeDrops` both use them. Home shows 5 drops (`suggestConcepts(…, 5)`), face drops in kid mode,
  and reloads its pond after a log or an undo.
- Variation comes from `src/gfx/variation.ts` (stable hashes): field pools rest as a
  slight oval from their id (`stretchOf`, so the shader and `sampleField` agree, which covers
  the Tune result pools too), pond pools get ±10 % size, `DropDot` gets a shape, a wobble
  target and ±6 % size from its seed or its concepts, Dock buds get a shape and a 0-8 %
  larger scale (never under the 44 px target). Tune pools keep their exact radius,
  because there size is the strength.

### Step 2 - Refraction and merged pool [opus]
- [x] P2 Drop refraction: backdrop structure or a stronger lens in
      `src/gfx/shaders/drop.frag.glsl`, judged in `#/lab`.
- [x] P3 merged pool: calm + connection keeps its teal, no hard cyan sliver inside the
      rim (`src/gfx/shaders/field.frag.glsl`).
- [x] Static tier and reduced motion still pleasant (no WebGL path checked).

Decisions (step 2):
- Both: a stronger lens and more structure. Backdrop bokeh 18 -> 30, smaller and a bit
  brighter. The drop raises faint differences from the average of its surroundings
  (gain 1.9 for small differences, 1.0 for strong ones such as a pool beside it, 1.1 at
  the rim), so the soft backdrop reads as a small flipped picture without going neon.
  Dispersion 3.5 % -> 2.5 %, a slight blur that grows toward the rim, and the inner
  caustic is screened instead of added, so a pool seen through the drop never clips to
  a hard cyan patch (that patch, not the field rim, was the "sliver" at 3x DPR).
- The pale merge came from the color math, not the shader: calm (195) and connection
  (355) are near complements, and `mixLab` capped the chroma boost, so they met in
  blue-gray. A merge now uses `mergeLab` (`src/gfx/color.ts`): the hue turns along the
  arc by share times (1 - hue distance / 180 deg), chroma and lightness averaged, so far
  hues keep the larger (or first) pool's hue. The spatial blend (`mixLab`, the shader)
  is unchanged, it must stay continuous. Unit tests in `field.test.ts`.
- Static tier: the fake refraction's source square is clamped inside the canvas; near
  the dock it left a visible rectangle in the drop.
- Judged by a Sonnet subagent at 390x844 (lab close-ups at 3x DPR): merged pool and
  fringe better, no regression; home before-shots came out blank (taken while the dev
  server reloaded), so home was judged after-only and by eye at 390 and 1440.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push, `gh run list` green, the live site opens at 390x844.

## Done - 2026-12-16
Shipped: brighter field and ink, smaller dock drop, quick-add home drops with stable
per-drop variation, stronger Drop refraction, hue-correct merged pools (`mergeLab`),
static-tier clamp. Full check, tests, build and e2e (54) green. Nothing left out.
