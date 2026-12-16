# 17b2 Lift the views - every screen at 4+

Depends on: 17b-play-and-ease.md
Read: `.specify/product.md` (Product principles: feels like a game),
`.specify/liquid-interaction.md`, `.todo/.done/17b-play-and-ease.md` (decisions
and the audit walk).

## Goal
The 17b re-audit (`.e2e/play/after/`, Sonnet, V = visual, P = want to play, 1-5)
left these views below 4: firstrun 3/2, home 4/3, tune 3/4, body 3/3, journal 2/1,
sandbox 3/3, settings 3/3, help 3/2, people 3/2, kids-choice 2/1, kids-drop 3/3,
kids-body 3/3. Lift them, with the same liquid language as home and the dock, never
a new shader. Nothing goes to `BACKLOG.md`; every finding is fixed here.

Decisions:
- One reusable backdrop: the home pond's clear drops (draggable, a tap spills) as a
  component, used by first run, kids choice, journal and people empty states. No new
  physics: it uses the shared `field`.
- Utility screens (settings, help, people) aim for V >= 4 and P >= 3: a settings
  page is not a toy; their P is "pleasant", and that goes into the final scores.
- Body and kids-body: the drop over the last tile row is accepted (the page scrolls
  and the row clears the drop); the lift is the figure, not the layout.

### Step 1 - Pond backdrop and empty states [opus]
- [x] Extract the home pond's clear drops into a component; home keeps its pools.
      `Pond.svelte` (`pools: PondPool[] | null`, `CLEAR_DROPS`); a pond only takes
      touches whose target is its own box (was: anywhere but controls), so cards and
      modals above it keep theirs and two ponds never fight.
- [x] First run: the pond behind the card; the hand drops 72 px with the DropDot
      wobble; kids choice as two large glossy drops (plain drop = adult, face drop =
      kid) with their captions; the kids "tap the drop" screen centers the face drop,
      lets it bob and sends a ripple ring out of it (reduced motion: static).
      While the welcome is open App renders no view and no dock and veils the shell
      (`visibility: hidden`), so the welcome's pond (lower half) sits on the bare
      canvas; the content is a glass card. The overlay stays modal.
- [x] Journal empty: 3 faint ghost pools on the pond and a "Log a feeling" pill
      that opens the quick log. People empty: two ghost drops joined by a liquid
      neck (CSS, as the dock buds) over a "Nobody yet" line, EN + SK natively.
      Ghost pools are dim water (OKLab L 0.5), the field has no alpha. People uses
      only the SVG goo drops (own filter, connection color, 55 % opacity, a slow
      lean), not the pond: the list sits mid-page between controls.
- [x] e2e for first run and journal empty follow; check 390x844 then 1440x900.

### Step 2 - Gloss on the utility screens and the toys
- [x] Help topics and people actions get a small family-colored DropDot at the left;
      settings sections become glass cards with a chevron on each fold and a small
      drop by its heading.
- [x] Sandbox: the empty pool frame shows a shallow tinted surface with a slow CSS
      wave (reduced motion: still); tune pools are one size per level so labels sit
      in an even grid; the body figure outline gets more opacity and a soft glow.
- [x] Home P: the empty-day drops drift slowly (CSS-free, a weak random force in
      `field`), 3 -> 5 drops.
      Decisions: drift is a 2.6 s timer in `Pond` that re-targets the clear drops (no
      physics change; off for reduced motion). The glass card is a global `.glass-card`
      in `theme.css`. Tune concept drops share one `DROP_R` (intensity default) in ask,
      compare and result; family pools still size by likelihood (the mechanic). The
      outline glow is in `BodyMap` (the body view). Looks are unchecked in the browser
      until the step 3 walk.

### Step 3 - Re-audit [opus]
- [ ] `node scripts/audit-walk.mjs <baseUrl> .e2e/play/after2`, Sonnet scores
      against the targets above; fix or write the reason under the Goal.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push, `gh run list` green; shots in `.e2e/play/after2/`.
