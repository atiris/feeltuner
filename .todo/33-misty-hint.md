# 33 - Misty as the hint: drag him onto an emotion

Depends on: 31-misty-intro.md

Misty (the dock drop) becomes the app's helper: dragging him onto an emotion opens
that emotion's card (a description), while a tap/click on the emotion still selects
it. Misty returns to his home corner after the card opens.

Touches: `src/app/Dock.svelte`, `src/app/dock-state.svelte.ts`, `src/app/Tune.svelte`,
`src/app/HomeDrops.svelte`, `src/app/Sandbox.svelte`, `src/app/Journal.svelte` (wherever
emotion drops/chips are shown), a new `src/app/ConceptCard.svelte`, locales, `.specify/product.md`.

### Step 1 - Drop targets and the emotion card [opus]
- [ ] Emotion targets: every element that shows one concept (tune drops, home drops,
      sandbox and journal chips) carries `data-concept="<id>"`. While Misty is dragged,
      the target under him is found by `document.elementsFromPoint` (ignoring Misty
      himself) and glows softly; releasing on it opens the card. Releasing elsewhere
      keeps today's drag behavior (side switch). The dock's side switch must not fire
      when he was released on a target.
- [ ] `ConceptCard.svelte` in the existing `Sheet`: the concept's name, family color drop,
      its description and body/need hints from `src/content/model.json` (reuse the help
      or search text that already exists for concepts; add missing description keys in
      EN and SK only where none exists). One "Choose this feeling" action selects it in
      the current view when the view supports selecting; Close returns focus to Misty.
- [ ] Discoverability: Misty's first-run introduction (plan 31) or a one-time bubble
      the first time Tune opens says "drag me onto a feeling and I tell you about it".
- [ ] Keyboard alternative: a focused emotion + `?` opens the same card.
- [ ] Spec line in `.specify/product.md`.
- [ ] Checks: `npm run check`, related tests, one e2e (drag Misty onto a tune drop ->
      the card shows; click the same drop -> it is selected, no card); Playwright MCP at
      390x844 and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
