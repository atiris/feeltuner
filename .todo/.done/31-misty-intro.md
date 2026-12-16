# 31 - Misty and the first-run introduction

The drop gets a name, Misty, and a character: an empathetic friend and explorer of
emotions (EN and SK, the name is "Misty" in both; Slovak written natively, Misty is
"on"). The first run becomes Misty's introduction instead of the card steps in
`src/app/FirstRun.svelte` (`hand`, `mode`, `drop`). This plan covers the arrival, the
introduction and the home side; steps 2 and 3 of the welcome are `32-misty-intro-profile-ai.md`.

Touches: `src/app/FirstRun.svelte`, `src/app/Dock.svelte`, `src/app/dock-state.svelte.ts`,
`src/app/profile-state.svelte.ts` (`chooseSide`), `src/gfx/field.ts`, locales, `.specify/product.md`,
`.specify/liquid-interaction.md`, e2e of the first run. No DB change (handedness is already stored).

### Step 1 - Arrival, introduction, home by dragging [opus]
- [x] Arrival: on a fresh device, several clear droplets appear spread over the screen,
      drift toward the center and merge (field metaballs, the existing merge) into Misty
      in the middle, about 1.5-2.5 s. `static` tier / reduced motion: Misty fades in at
      the center, no motion.
- [x] Introduction: a speech bubble next to Misty (not a modal card): Misty introduces
      himself in 1-2 short sentences (empathetic friend, explorer of emotions).
- [x] Home side: Misty then asks where he should live: "drag me to the bottom-left or
      bottom-right corner; you can move me any time". The two corners glow softly as
      targets. Releasing Misty in a corner zone (a generous zone, about a quarter of the
      width and the lower third) IS the confirmation: no Next button. He settles there,
      `chooseSide(side)` stores it and the welcome goes on to step 2. Released elsewhere,
      he floats back to the center and the hint pulses once. Keyboard: arrow Left/Right +
      Enter on the focused Misty does the same (a11y), and a visually small "Skip" link
      stays for the whole welcome (`closeFirstRun`).
- [x] Desktop and phone alike (desk wording may differ: "bottom-left/right of the window").
- [x] Spec: `.specify/product.md` and `.specify/liquid-interaction.md` name Misty, his
      character and this arrival (WHAT, not how).
- [x] Checks: `npm run check`, related unit tests, first-run e2e updated (drag to a corner
      via mouse steps), Playwright MCP at 390x844 and 1440x900: arrival, drag left, drag right,
      drop in the middle returns him.
- Decisions: Misty on the welcome is the stage's glass drop (`gfx.place`) under a
  transparent touch button in the new `MistyIntro.svelte`, so he looks the same as the
  dock that follows. The arrival is a pure `Arrival` class (`misty-arrival.ts`) over the
  field: targets glide to the center over 1.7 s and the droplets join two by two; the
  merged pool hands over to the glass drop (about 1.8 s in all). The corner zone
  (`homeZone` in dock-math) is judged where the finger let go, not where the spring
  is. Steps 2-3 stay the old cards until plan 32; Misty sits in his corner meanwhile,
  the nav keeps clear of him and Skip moved to a small top-right link. `readSafe` moved
  from Dock to `readSafeInsets` in dock-state for both.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: Misty's arrival from clear droplets (still tier / reduced motion: he appears),
his introduction in a speech bubble, home by dragging to a glowing corner (arrow keys +
Enter too), floating back when let go elsewhere, small Skip for the whole welcome, specs
in `product.md` and `liquid-interaction.md`. Tests kept to the essentials: the arrival
engine and the home zone (unit), the first-run e2e (miss, then drag to the left corner).
Skipped for plan 17: an e2e for the keyboard path and the arrival on the GL tiers
(checked by hand in the Playwright MCP at 390x844 and 1440x900). Full e2e: one relay
test timed out under the parallel run and passed alone, the known flake in BACKLOG.md.
