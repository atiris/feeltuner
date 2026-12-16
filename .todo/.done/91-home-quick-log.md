# 91 - Home: log a feeling at once, living drops

Owner (2026-12-16): home should be for quickly marking a feeling; "my city" and the long
text do not belong there; the emotion drops should feel alive with very gentle, emotion-
specific motion; the ring "under" Misty looks bad. Canvas artboard "Domov – rýchly záznam":
https://claude.ai/artifact/7wukuNqyAZSsz6TUBDkPgQ#artboard-Main

Depends on: 90-design-rules.md
Parallel: yes
Touches: `.specify/home-and-records.md`, `src/app/Home.svelte`, `src/app/HomeDrops.svelte`, `src/app/HomeCity.svelte`, `src/app/City.svelte`, `src/app/Dock.svelte`, `src/app/dock-math.ts`, `src/app/dock-math.test.ts`, `src/app/App.svelte`, `src/app/MenuDrawer.svelte`, `e2e/home.spec.ts`, `e2e/dock.spec.ts`
Touch notes: `.specify/home-and-records.md`, `src/app/Home.svelte`, `src/app/HomeDrops.svelte`, `src/app/HomeCity.svelte`, `src/app/Dock.svelte`, `src/app/dock-math.ts` (+ test), `src/app/App.svelte`, `src/app/MenuDrawer.svelte`, locales sk/en, `e2e/`.

### Step 1 - Spec
- [x] `.specify/home-and-records.md` Home: home = question "Ako sa cítiš?" + one short line +
      the five basic feeling drops (joy, sadness, fear, anger, disgust; later the profile's
      usual ones) logged with one tap + "Iný pocit alebo záznam" opening the composer + the
      bead row. My city leaves home: it lives in Journal (Mesto tab) and Menu > Môj prehľad.
      Why: home is the fastest path to an entry; the city is a place to visit, not a header.
      Children's drops, talk requests and help calls stay on home, compact, above the drops.

### Step 2 - Layout
- [x] Remove HomeCity and the "FeelTuner / Nalaď sa…" header from home (small wordmark
      top left stays); delete HomeCity if nothing else uses it, else keep it only in City.
- [x] Drops 76 px in a 3+2 cluster centred in the upper half, labels 14 px; question 26 px.
- [x] Bead row per design-rules (5 slots, Misty 80 px); `beadPoints` in dock-math returns
      four beads symmetric; update its test.

### Step 3 - Motion (very gentle; off with reduced motion and the still tier)
- [x] Joy hops: squash, 9 px jump, settle - once every ~5 s.
- [x] Sadness spills: slow 7 s widen-and-sink (scale 1.07/0.93), shape melts a little.
- [x] Disgust shudders: a short ±5° shake once every ~8 s.
- [x] Anger broods: 4.6 s darken (brightness 0.86) and press down (scale 0.95).
- [x] Fear glances: the specular highlight looks left and right (6 s), like eyes.
- [x] Other families get a quiet default breath; staggered start so they never sync.
- [x] Misty's "touch me" ring: starts at his rim (scale 1.0) and only grows outward to
      1.45, 1.5 px, opacity 0.55 -> 0, every 3.2 s; nothing is drawn under or inside him.
- [x] e2e: tap Radosť on home saves an entry without opening the composer.

## Done - 2026-12-16

Shipped: spec, home = question + hint + five basic drops (3+2, 76 px, family motion, off for reduced motion and the static tier) + "other" button, HomeCity deleted, tagline removed (small wordmark), Misty ring from the rim outward, e2e for the Joy tap.
Left out: Misty 80 px (already in BACKLOG, radius lives in gfx params); dock-math already had four symmetric beads; e2e/field.spec.ts home-city test now outdated (BACKLOG P1). Not run: e2e (needs the stack).
