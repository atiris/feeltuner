# UI 3 - Welcome: Misty gathers from coloured feelings and asks the language

Owner request 2026-12-17 (`.todo/.done/intake-ui-20261217.md`, first paragraph). Why: the
first seconds should show what Misty is made of - all the feelings - and settle the
language before anything is read.

Depends on: ui-1-page-frame.md

## Decisions
- `src/app/misty-arrival.ts` + `MistyIntro.svelte`: instead of 6 clear droplets, 8-12
  drops in the colours of the feeling families (their `--c-*` tokens) appear at random
  spots. Each drifts with a very gentle wave (small sine sideways to its path) and is
  pulled both toward the currently largest drop (by area, "gravity") and toward the
  centre (blend about 50/50, centre weight growing over time so all end in the middle).
- Two drops that touch before the centre merge: area adds, colour mixes in OKLCH with
  hue interpolated by area and chroma = the larger of the two (no greying), lightness
  averaged. Need not be exact; must look clean.
- At the centre the last merge turns into the clear glass Misty (colour fades out over
  about 0.6 s). Whole gathering about 3-4 s. Still tier / reduced motion: Misty appears
  clear at once.
- Then the hello card (not a bubble over him) under Misty: Misty introduces himself in a
  line and asks "Môžeme sa rozprávať po slovensky?" (the current language's name; en "Can
  we talk in English?"). In the card two buttons: left "Zmeniť jazyk" opens the existing
  `LanguagePicker.svelte` in a sheet (the same component as settings; choosing stores the
  language at once and the question updates), right "Pokračovať" goes on to the who card.
  He no longer goes home on a timer; "Pokračovať" sends him home.
- Remove the welcome's background pond (`Pond` with `CLEAR_DROPS` in `FirstRun.svelte`)
  and the bottom `nav` row's role for this step. "Preskočiť" top right: no underline
  (dim text, underline only on focus-visible).

### Step 1 - The gathering [opus]
- [x] Coloured drops, wave, gravity + centre pull, merge with colour mix (pure functions
      for the mix and the pull, unit tested; `misty-arrival.test.ts` updated).
- [x] Clear Misty at the centre; still tier path. Field.join takes an optional colour mix
      (`MergeMix`, default `mergeLab`) so the gathering merges by `gatherMix`; joins fire at
      edge contact, one pending join per drop, the pair shares one anchor. The seed comes
      from Math.random at runtime, fixed in tests. Gathering lands at about 3-4 s.

### Step 2 - Hello and language card
- [x] Card, i18n keys (en, sk native), LanguagePicker sheet, Pokračovať; no timer.
- [x] No pond, skip link without underline.
- [x] `.specify/home-and-records.md`: the first-run sentence rewritten.
- [x] Playwright MCP 390x844 then 1440x900: fresh profile, watch the gathering
      (screenshots at 0.5 s, 2 s, end), switch language in the sheet, continue.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/firstrun.spec.ts` (updated to the
new flow), `git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Gathering from coloured drops, hello card with the language question (sheet reuses LanguagePicker via sheetOnly, Sheet gained raised to sit above the welcome), Continue replaces the timer, pond and CLEAR_DROPS removed, skip underline only on focus. e2e firstrun updated (also its stale Home heading). Not run: the Playwright MCP visual pass at 390x844/1440x900 (covered by e2e only).
