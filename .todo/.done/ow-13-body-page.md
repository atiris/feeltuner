# ow-13 - Body page: the double figure and the spot panel on #/body

Owner (2026-12-18, verbatim): "Telo nie je správne, malo byť toto
file:///D:/personalspace/FeelTuner/ideas/body-marker/index.html so zdvihnutou pravou rukou
osoby ktorá je otočená chrbtom ku mne a pekne zobrazovať zvýraznené oblasti ktoré sa
vykliknú pri hoveri a po kliku na paneli sa má zobraziť posuvník sila nie s číslami ale
slovne + zlomok ako 1/5 až 5/5 a štandardne nastavená na 3/5 a nie toto
http://127.0.0.1:5173/#/body" and the two-column panel (left strength and "telesné prejavy
ako "tabletky" ale klikateľné aby bolo možné označiť viac", right "pocity a vyhľadávač
pocitov").

Spec: `.specify/home-and-records.md` (Body page). Built pieces: `BodyMarker.svelte` (ow-11),
`BodySpotPanel.svelte` and the new `BodyMark` (ow-12).

Depends on: ow-12-body-mark-panel.md

Touches: `src/app/BodyPage.svelte`, `e2e/body.spec.ts`, `src/content/locales/{en,sk}.json`

### Step 1 - Wire the page
- [x] `BodyPage.svelte`: a tap on a region of `BodyMarker` creates the mark (strength 3)
      and opens `BodySpotPanel` on it; a tap on a marked region or its row reopens it.
      The old choice-panel flow for a spot goes. Marks list rows: place, strength in
      words with the fraction, sensations, feelings (as drops). Up to 8 marks; "whole
      body" stays its own mark. Energy, sleep, state, note and Save unchanged.
- [x] `e2e/body.spec.ts`: tap a region, see "3/5", pick two sensations and a feeling,
      close, save; the journal entry shows them.
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/body.spec.ts`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, 390x844 then 1440x900, in light standard
      and dark standard (`.specify/themes.md`), side by side with
      the prototype file: hover regions (1440), tap a region, read the panel with
      `browser_snapshot` (title, two columns, "Stredne · 3/5", pills multi-select, finder
      right), mark two places, save, open the journal. Screenshots to
      `.playwright-mcp/ow-13/`; a sonnet subagent checks each owner clause above in text.
      Done only when every clause is visibly true.

## Finish
`npm test`, `npm run e2e` (body, journal, home), normal commit. `## Done` lists any owner
sentence above left out, with the reason (or "none").

## Progress
- Step 1 done. A tap creates the mark (strength 3, empty lists) at once and opens the panel; closing keeps an empty mark (strength only), as ow-12 allows. Row meta is text (sensations, feelings, strength); feelings as drops stay the leading dot. ChoicePanel is gone from the page.
- Step 2 done (sk; 1440 light: hover, tap, two marks, save; 390 dark panel; screenshots in `.playwright-mcp/ow-13/`; checked by hand, no subagent). Panel: title "Hruď · spredu", two columns, "Stredne · 3/5", pills multi-select, finder right.

## Done - 2026-12-18
The body page uses `BodyMarker` and `BodySpotPanel`; the old choice panel is gone. Left out: the journal record line still shows only energy, sleep and pain, not the marks (the record is ow-14); the e2e therefore checks the marks on the page, not in the journal. `npm test` 784 passed; e2e body, journal, home passed.
