# 33 - Misty as the hint: drag him onto an emotion

Depends on: 31-misty-intro.md

Misty (the dock drop) becomes the app's helper: dragging him onto an emotion opens
that emotion's card (a description), while a tap/click on the emotion still selects
it. Misty returns to his home corner after the card opens.

Touches: `src/app/Dock.svelte`, `src/app/dock-state.svelte.ts`, `src/app/Tune.svelte`,
`src/app/HomeDrops.svelte`, `src/app/Sandbox.svelte`, `src/app/Journal.svelte` (wherever
emotion drops/chips are shown), a new `src/app/ConceptCard.svelte`, locales, `.specify/product.md`.

### Step 1 - Drop targets and the emotion card [opus]
- [x] Emotion targets: every element that shows one concept (tune drops, home drops,
      sandbox and journal chips) carries `data-concept="<id>"`. While Misty is dragged,
      the target under him is found by `document.elementsFromPoint` (ignoring Misty
      himself) and glows softly; releasing on it opens the card. Releasing elsewhere
      keeps today's drag behavior (side switch). The dock's side switch must not fire
      when he was released on a target.
- [x] `ConceptCard.svelte` in the existing `Sheet`: the concept's name, family color drop,
      its description and body/need hints from `src/content/model.json` (reuse the help
      or search text that already exists for concepts; add missing description keys in
      EN and SK only where none exists). One "Choose this feeling" action selects it in
      the current view when the view supports selecting; Close returns focus to Misty.
- [x] Discoverability: Misty's first-run introduction (plan 31) or a one-time bubble
      the first time Tune opens says "drag me onto a feeling and I tell you about it".
- [x] Keyboard alternative: a focused emotion + `?` opens the same card.
- [x] Spec line in `.specify/product.md`.
- [x] Checks: `npm run check`, related tests, one e2e (drag Misty onto a tune drop ->
      the card shows; click the same drop -> it is selected, no card); Playwright MCP at
      390x844 and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
- Decisions: Tune and the sandbox paint their drops on the field, so `elementsFromPoint`
  alone cannot see them: a view registers `useHintView` (`concept-hint.svelte.ts`) with a
  field hit-test and its own way to choose; DOM targets fall back to `data-concept`, and
  "Choose" taps the target's enabled button (home drops, quick-log tiles log as a tap
  does). Tune result chips and compare cards carry `data-concept` too; a Tune drop
  glows with a halo, DOM targets with `[data-hint-over]` in `theme.css`; sandbox pool
  drops are explained but get no halo. Journal names became one span per feeling (no
  choose there). The card's "body/need hints" is the existing `advice.concept.*.tells`
  ("What it tells you"); the model has no per-concept body link, so no new texts. The
  tip is Misty's existing corner bubble (`MistyNotice`, close key renamed to
  `misty.notice.close`), once per device via the `hintTipSeen` setting.

## Done - 2026-12-16
Shipped: drag Misty onto any feeling (Tune and sandbox drops, home drops, quick-log
tiles, Tune chips and compare cards, journal names) -> it glows, letting go opens the
concept card (meaning, example, contrast, what it tells you; kid text in kid mode) with
"Choose this feeling" where the view can select, and Misty floats home without a side
switch; `?` on a focused feeling opens the same card; one-time tip bubble on the first
Tune; spec in `product.md`. Tests: one e2e (`e2e/hint.spec.ts`, drag -> card, tap ->
selected, no card). Skipped for plan 17: e2e for the keyboard path, home/journal/sandbox
targets and kid mode (checked by hand in the Playwright MCP at 390x844 and 1440x900).
Full e2e: city and relay timed out under the parallel run and pass alone (known flake
in BACKLOG.md).
