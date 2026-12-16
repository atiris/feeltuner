# 52 - Composer in the talk position

Spec: `.specify/home-and-records.md` (The talk position and the composer). Replaces the
arc layout of plan 44; the unfold/pour/strength logic in `src/domain/composer.ts` stays.

Depends on: 50-home-centred.md
Touches: `src/app/composer-math.ts` (+ test), `src/app/Composer.svelte`,
`src/app/composer-state.svelte.ts`, `src/app/Dock.svelte`, new `src/app/MistySays.svelte`,
new `src/app/QuickMixer.svelte`, `src/app/SearchPanel.svelte`, locales, `e2e/composer.spec.ts`,
`.specify/product.md` 3., `.specify/liquid-interaction.md` Composer.

### Step 1 - Layout and the talk position [opus]
- [ ] `composerLayout(vw, vh, radius, safe)`: Misty at x = centre, y = 58% of the safe
      height, scale 1. Speech bubble zone directly above him (max 3 lines). Above that,
      up to the top safe edge: the feeling picker as rows of drops (not arcs), the
      marked drop and its corrections in the first row, the quick mixer strip at the very
      top. Below Misty: the record type row (6 beads with labels; only `mind` exists
      until plan 53, render the row from a list so 53 only adds entries), then one row
      back / cancel / confirm. Every target 44 px, 64 px apart; labels never overlap
      (reuse `footprint`/`collide`). Desktop: the picker is at most 720 px wide, centred.
- [ ] `MistySays.svelte`: Misty's bubble above him; shows the prompt of the current step
      ("What do you feel?", the marked feeling's short meaning, "Pour it into me?",
      saved). Replaces texts shown elsewhere in the composer.
- [ ] `QuickMixer.svelte`: poured feelings as overlapping coloured drops sized by
      strength, OKLab-mixed colour between them, the curated blend's name when two form
      one; tap one to remove it from the pour.
- [ ] Glide: Misty springs from the dock to the talk position and back on close; the
      city fades with the existing veil. Search bead moves into the picker's top row.
- [ ] Specs rewritten; e2e composer path updated (family -> feeling -> pour -> confirm
      -> journal); Playwright MCP 390x844, 360x740, 1440x900; screenshots judged by a
      subagent against the spec.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
