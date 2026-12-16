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
- [ ] Arrival: on a fresh device, several clear droplets appear spread over the screen,
      drift toward the center and merge (field metaballs, the existing merge) into Misty
      in the middle, about 1.5-2.5 s. `static` tier / reduced motion: Misty fades in at
      the center, no motion.
- [ ] Introduction: a speech bubble next to Misty (not a modal card): Misty introduces
      himself in 1-2 short sentences (empathetic friend, explorer of emotions).
- [ ] Home side: Misty then asks where he should live: "drag me to the bottom-left or
      bottom-right corner; you can move me any time". The two corners glow softly as
      targets. Releasing Misty in a corner zone (a generous zone, about a quarter of the
      width and the lower third) IS the confirmation: no Next button. He settles there,
      `chooseSide(side)` stores it and the welcome goes on to step 2. Released elsewhere,
      he floats back to the center and the hint pulses once. Keyboard: arrow Left/Right +
      Enter on the focused Misty does the same (a11y), and a visually small "Skip" link
      stays for the whole welcome (`closeFirstRun`).
- [ ] Desktop and phone alike (desk wording may differ: "bottom-left/right of the window").
- [ ] Spec: `.specify/product.md` and `.specify/liquid-interaction.md` name Misty, his
      character and this arrival (WHAT, not how).
- [ ] Checks: `npm run check`, related unit tests, first-run e2e updated (drag to a corner
      via mouse steps), Playwright MCP at 390x844 and 1440x900: arrival, drag left, drag right,
      drop in the middle returns him.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
