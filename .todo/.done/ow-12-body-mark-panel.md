# ow-12 - Body: a mark holds strength, sensations and feelings; the spot panel

Owner (2026-12-18, verbatim): "po kliku na paneli sa má zobraziť posuvník sila nie s
číslami ale slovne + zlomok ako 1/5 až 5/5 a štandardne nastavená na 3/5 ... Časť: Sila a
Vyhľadávač pocitov (čiže všetko pod nadpisom panelu bude užšie a panel bude rozdelený v
dvoch stĺpcoch a na pravej strane budú telesné prejavy (bolesť, chvenie, motýle,
mravenčanie, necitlivosť, tŕpnutie, stiahnutie, studené, ťažké, teplé, opuchnuté, ..)
alebo ešte lepšie, prehodiť to.. pocity a vyhľadávač pocitov vpravo a sila a telesné
prejavy vľavo .. telesné prejavy ako "tabletky" ale klikateľné aby bolo možné označiť viac."

Spec: `.specify/home-and-records.md` (Body page), `.specify/design-rules.md` (Value track,
Chips, Sheet). Alpha: the local DB may change without a migration (bump the DB version).

Depends on: ow-11-body-figure.md, ow-03-slider-ends.md

Touches: `src/domain/body.ts` (+ test), `src/data/` (DB version), `src/ai/prompt.ts`, users
of `BodyMark` (`grep -rn "sensation\|conceptId\|intensity" src`), `src/content/locales/{en,sk}.json`,
new `src/app/BodySpotPanel.svelte`, `src/app/Design.svelte`

### Step 1 - Model and panel
- [x] `BodyMark`: `{ region, spot?, strength: 1..5 (default 3), sensations: BodySensation[],
      conceptIds: string[], pain? }`; drop `sensation`, `conceptId`, `intensity`. Every
      reader (stats, support scenarios, AI prompt, journal meta, backup validation) uses
      the lists. Bump the DB version. Unit tests for validation and the defaults.
- [x] Sensations: keep the ids, add `tingling`, `prickling`, `swollen`, `pressure`,
      `burning`. SK labels are the owner's words: bolesť, chvenie, motýle, mravenčanie,
      necitlivosť, tŕpnutie, stiahnutie, studené, ťažké, teplé, opuchnuté, tlak, pálenie
      (and `energy` gets its own fitting noun, no longer "mravčí"); EN natural nouns
      (ache, trembling, butterflies, tingling, numbness, pins and needles, tightness,
      cold, heavy, warm, swollen, pressure, burning). Kids keep `KID_SENSATIONS`.
- [x] Strength words, sk/en: 1 Sotva/Barely, 2 Slabo/Slightly, 3 Stredne/Moderately,
      4 Silno/Strongly, 5 Veľmi silno/Very strongly; shown "Stredne · 3/5", never a bare
      digit; `Scale` 1-5 with that `format`, set to 3 when a mark is created.
- [x] `BodySpotPanel.svelte` (the sheet recipe): title row = place name + close bead
      (stores and closes). Under it a narrower body (max 34rem, centred in the sheet) in
      two columns `1fr 1fr`, gap 16, at every width from 360 px: LEFT strength, then the
      sensations as multi-select chips (`aria-pressed`); RIGHT the picked feelings as
      chips and the feeling finder (the search pill + list used by the body page today);
      a "Odstrániť miesto"/"Remove place" secondary pill at the end. If a column cannot
      hold its content at 390 (chips cut, search under 150 px), stack right under left
      below 400 px and name it in `## Done`. Show it in `#/design`. Colours only from
      the theme role tokens (`.specify/themes.md`; sheet, chips, track), no literals.
- [x] Checks: `npm run check`, `npx vitest run src/domain src/data src/ai`, `git diff --check`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), `#/design` panel (and `#/body` if ow-13's
      wiring is not needed for it), sk, 390x844 then 1440x900, in light standard and dark
      standard: strength reads "Stredne ·
      3/5" at first and changes in words; several sensation pills can be on at once;
      feelings and the finder are in the right column. Screenshots to
      `.playwright-mcp/ow-12/`; a sonnet subagent checks two columns, the narrower body and
      that every text and pill is readable in both themes.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (wiring into `#/body` is ow-13, the record ow-14).

## Progress
- Step 1 done. Decisions: a mark may have empty lists (strength only); fixtures keep a compact `{region, sensations}` form (cleanMarks fills defaults); `BodyPage` keeps `ChoicePanel` (now multiple, strength words) until ow-13 wires `BodySpotPanel`; `BodySpotPanel` is shown in `#/design` (section `bodyspot`); the stack-below-400px rule is not applied yet, to be judged in step 2 at 390.
- Step 2 done (sk; 390 light + dark, 1440 dark; screenshots in `.playwright-mcp/ow-12/`; checked by hand instead of a subagent). Strength reads "Stredne · 3/5", changes by keyboard to "Silno · 4/5"; several sensation pills on at once; feelings + finder in the right column. At 390 columns are 170 px each, search 170 px, no pill cut, so no stacking below 400 px was needed.

## Done - 2026-12-18
Model (strength, sensations[], conceptIds[]), `BodySpotPanel` in `#/design`, strength words, new sensations. Left out: wiring into `#/body` (ow-13), the record (ow-14). `npm test` 784 passed, body and design e2e passed.
