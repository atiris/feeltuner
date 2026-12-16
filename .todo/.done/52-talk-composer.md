# 52 - Composer in the talk position

Spec: `.specify/home-and-records.md` (The talk position and the composer). Replaces the
arc layout of plan 44; the unfold/pour/strength logic in `src/domain/composer.ts` stays.

Depends on: 50-home-centred.md
Touches: `src/app/composer-math.ts` (+ test), `src/app/Composer.svelte`,
`src/app/composer-state.svelte.ts`, `src/app/Dock.svelte`, new `src/app/MistySays.svelte`,
new `src/app/QuickMixer.svelte`, `src/app/SearchPanel.svelte`, locales, `e2e/composer.spec.ts`,
`.specify/product.md` 3., `.specify/liquid-interaction.md` Composer.

### Step 1 - Layout and the talk position [opus]
- [x] `composerLayout(vw, vh, radius, safe)`: Misty at x = centre, y = 58% of the safe
      height, scale 1. Speech bubble zone directly above him (max 3 lines). Above that,
      up to the top safe edge: the feeling picker as rows of drops (not arcs), the
      marked drop and its corrections in the first row, the quick mixer strip at the very
      top. Below Misty: the record type row (6 beads with labels; only `mind` exists
      until plan 53, render the row from a list so 53 only adds entries), then one row
      back / cancel / confirm. Every target 44 px, 64 px apart; labels never overlap
      (reuse `footprint`/`collide`). Desktop: the picker is at most 720 px wide, centred.
- [x] `MistySays.svelte`: Misty's bubble above him; shows the prompt of the current step
      ("What do you feel?", the marked feeling's short meaning, "Pour it into me?",
      saved). Replaces texts shown elsewhere in the composer.
- [x] `QuickMixer.svelte`: poured feelings as overlapping coloured drops sized by
      strength, OKLab-mixed colour between them, the curated blend's name when two form
      one; tap one to remove it from the pour.
- [x] Glide: Misty springs from the dock to the talk position and back on close; the
      city fades with the existing veil. Search bead moves into the picker's top row.
- [x] Specs rewritten; e2e composer path updated (family -> feeling -> pour -> confirm
      -> journal); Playwright MCP 390x844, 360x740, 1440x900; screenshots judged by a
      subagent against the spec.

Progress (2026-12-16, session 1): bullets 1-4 shipped; unit tests, `npm run check` and the
composer, composer-search, sandbox, dock and journal e2e pass on mobile and desktop.
Decisions:
- Phones hold 3 picker rows of 4 (12 slots), 1440x900 4 rows of 8. A layer bigger than
  the picker pages: its last slot is a glass "more" bead (`data-role="more"`). After a
  pour the start layer has 14 drops, so the context drops come first (nearest Misty, the
  next step) and the families follow, paged on phones.
- The marked drop sits in the middle of the first row, its corrections beside it
  (2 on phones, up to 6 on desktop); its pool caps at 26 px radius (`MARKED_R`) and its
  label is 84 px like the others, strength shown inline while dragging.
- The search bead sits at the right end of the top strip, the mixer left of it.
- Mixer drops are 44 px targets overlapping by 10 px; the pool under them is a CSS
  `linear-gradient(in oklab ...)` of their colours; the first curated blend is named.
- The bubble also carries the sandbox tag and the context chips (replacing the old
  chips under Misty and the top sandbox line). Slovak bubble texts avoid gendered forms.
- Misty is never shrunk any more: `gfx.shrink`, `drawnParams` and `MISTY_SCALE` are gone.
  While a full-screen panel (body, meaning) is open Misty's button is hidden, because at
  the talk position he covered the panel's Done button.
- SearchPanel had no position of its own (it borrowed nothing from Composer's scoped
  `.panel`): it is now absolutely placed with z-index 2 over the search bead.
- Kind row: `RECORD_KINDS = ['mind']` in `domain/composer.ts`, `composer.kind` state,
  labelled "Feelings" / "Pocity"; the layout already balances 6 beads into rows.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

Progress (2026-12-16, session 2): bullet 5 shipped. Layout measured in the browser at
390x844, 360x740 and 1440x900: no overlapping targets (only the intended 10 px mixer
overlap), all 44 px, nothing off screen, desktop picker 660 px centred, cancel glides
Misty home. The screenshot review's "corrections not beside the marked drop" was a
misread (the first row is the one nearest Misty; sadness has no corrections); the dim
correction labels are the spec's faint drops and keep their dark halo.
Decisions:
- The owner found the composer cluttered ("one on top of another"). Two causes, fixed:
  the city pool's setup effect in `HomeCity.svelte` read the tilt, so every tilt change
  re-added the pool unveiled under the composer (now untracked; the parallax effect
  only retargets); and the home UI stayed at 10 % opacity with blur behind the picker,
  now it fades fully out (`.ui.composing` opacity 0).
- The owner asked for a Fable proposal for the home arrangement: written to
  `.research/home-layout.md` (questions Q1-Q7 open for the owner, nothing applied).

## Done - 2026-12-16
Shipped: composer in the talk position (`composerLayout` rows, `MistySays` bubble,
`QuickMixer`, record type row, glide to and from the dock), specs `product.md` 3. and
`liquid-interaction.md` Composer rewritten, composer e2e on the new path, city pool and
home ghost no longer show under the composer. Tests skipped for plan 17: unit tests of
`MistySays`/`QuickMixer` rendering, an e2e for paging with the "more" bead and for
removing a drop from the mixer. Left out: the home re-arrangement (proposal only, in
`.research/home-layout.md`, waiting for the owner's answers).
