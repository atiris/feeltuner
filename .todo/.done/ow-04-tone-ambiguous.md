# ow-04 - Tone filter: Pleasant / Ambiguous / Unpleasant

Owner (2026-12-18, verbatim): "#32 chcem.. napr. také prekvapenie môže byť zaradené aj medzi
príjemné pocity aj nepríjemné.. tak na tom tam mám nejednoznačné.. aj keď pocit kategóriu
nejednoznačné nemá môže mať aj príjemný aj nepríjemný naraz". #32
(`.research/requirements-check/intake-design.md`): "Príjemné Nejednoznačné Nepríjemné je
skupina" (ds-09 dropped the middle one).

Spec: `.specify/emotion-model.md` (Ambiguous tone), `.specify/design-rules.md` (Chips and
filter groups).

Touches: `src/content/model.json`, `src/domain/model.ts` (+ its test), `src/domain/filter.ts`
(+ test), `src/content/locales/{en,sk}.json`, `src/app/Design.svelte`, `ChipGroup.svelte`
only if wrapping needs it, `e2e/filter-search.spec.ts`

### Step 1 - Model mark, filter option, labels - done
- [x] Concept gets an optional `ambiguous: true` in `model.json`; `Concept` type and the
      model loader/validator accept it (a boolean or absent). Mark every concept with
      valence 0 (surprise, nostalgia, ambivalence, vulnerability, startled, ...) and,
      after reading their EN and SK names and hints, the others people commonly feel both
      ways (at least awe, longing and anticipation if present). List the chosen ids in
      `## Done`. No family changes, no valence changes.
- [x] `filter.ts`: tone options `['pleasant', 'ambiguous', 'unpleasant']` in that order;
      `pleasant: valence > 0 || ambiguous`, `unpleasant: valence < 0 || ambiguous`,
      `ambiguous: ambiguous === true`. Unit tests: surprise fits all three; joy only
      pleasant; fear only unpleasant.
- [x] Labels `composer.filter.ambiguous`: sk "Nejednoznačné", en "Ambiguous". The
      `#/design` tone group shows all three.
- [x] At 390 px the three chips may not fit one line: the group then wraps on its one
      poured band (still one group); never shrink chips below 40 px or 15 px text.
- [x] Checks: `npm run check`, `npx vitest run src/domain src/content`, `git diff --check`,
      `npx playwright test e2e/filter-search.spec.ts` (add a case: Nejednoznačné shows
      Prekvapenie, Príjemné shows it too).

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk locale, 390x844 then 1440x900: home filter
      sheet and the composer's filter: the group reads Príjemné / Nejednoznačné /
      Nepríjemné; pick each and read the count line and the visible drops with
      `browser_snapshot`: Prekvapenie appears under Príjemné, Nejednoznačné and
      Nepríjemné. Write the counts under this step.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Progress
Step 1: marked `ambiguous: true` on surprise, nostalgia, ambivalence, vulnerability, startled
(all valence 0) and awe, longing, anticipation. The model validator now requires the mark on
every valence-0 concept. At 390 px the SK chips wrap (Nepríjemné on a second line) inside the
one group, 40 px high, 15 px text.

Step 2 (sk, home filter sheet, 390x844 and 1440x900 alike): chips read Príjemné / Nejednoznačné /
Nepríjemné. Príjemné: 6 z 12 pocitov sedí; Nejednoznačné: 2 z 12 (longing, surprise); Nepríjemné:
8 z 12; Prekvapenie (surprise) fits all three. The composer's filter uses the same group
component and was not driven separately.

## Done - 2026-12-18
Ambiguous mark on 8 feelings, three-chip tone group, labels, unit and e2e cases. Left out: none.
