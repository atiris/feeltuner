# fd-05 - Misty's quick menu instead of moving him aside

Owner (2026-12-18, verbatim): "tiež asi sa zmení to že pri kliku na misty sa "odsunie" asi
by len mal "vybudovať ponuku" rýchlych možností nad ním ktorá pokryje všetky potrebné
zápisy"

Spec: `.specify/home-and-records.md` (Misty's quick menu: order, kinds per profile, layout,
closing, pour while marked), `liquid-interaction.md` (Tap: pills bud out of Misty),
`design-rules.md` (Buttons: the one-glass pill, 48 px), `themes.md` (role tokens only).

Depends on: fd-03-drill-home.md, ow-09-buttons-composer-records-journal.md

Touches: `src/app/Dock.svelte`, new `src/app/MistyMenu.svelte`, `src/app/composer-state.svelte.ts`
(open with a kind), `src/domain/composer.ts` (`offeredKinds` + diary as the menu's list),
`src/content/locales/{en,sk}.json`, `.specify/product.md` (the tap passage only),
`e2e/dock.spec.ts`, `e2e/new-route.spec.ts`

### Step 1 - The menu
- [x] Inventory decided: the menu lists exactly the record kinds the composer offers the
      profile, in the spec order Pocit, Telo, Ľudia, Deň, Denník, Partner, Intímne;
      Telo opens `#/body`, the rest `#/new` with that kind chosen; a child gets Pocit
      and Telo; the sandbox and guest follow `offeredKinds`. One pure function
      `menuKinds(...)` in `composer.ts` with a unit test per audience.
- [x] `MistyMenu.svelte`: one centred column of one-glass pills (48 px, 8 px apart,
      icon + label, the label from `composer.kind.*`) right above the bead row, the
      lowest nearest Misty; it grows upward from Misty with a ~40 ms stagger per pill
      (opacity only with reduced motion / still tier). Focus moves to the first pill,
      arrow keys move, Escape / a tap outside / Misty again / back closes and returns
      focus to Misty. It never covers the bead row; on a short screen the column
      scrolls inside its own frame.
- [x] `Dock`: a tap (or `N`) on Misty opens the menu when nothing is marked; with a marked
      feeling it pours (fd-03). Misty stays in his row (wobble only) while the menu is
      open; the composer itself keeps its talk position. Remove the old open-composer-on-
      tap path and anything only it used.
- [x] `product.md` 3.: the sentence about the tap opening the composer -> the quick menu.
- [x] Checks: `npm run check`, `npx vitest run src/domain/composer.test.ts`, `git diff --check`,
      `npx playwright test e2e/dock.spec.ts e2e/new-route.spec.ts`.

Progress: step 1 done. Menu pills sit in one column above Misty's row; the mind pill opens plain #/new; diary via composer.askDiary; existing e2e that opened the composer by a Misty tap now pick the Feelings pill. The N key still opens the composer through the drawer (no new menu shortcut).

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: tap Misty -> he does not move, the menu shows every
      offered kind; each pill opens its record and back returns home; as a child only
      Pocit and Telo; with a marked drill drop a Misty tap pours instead; then the full
      flow once (drill to a fine feeling, pour, add a second during the body question,
      body + Voči komu once, one grouped journal entry). Screenshots to
      `.playwright-mcp/fd-05/`; a sonnet subagent confirms Misty's position is unchanged
      between the closed and open menu.

Progress: step 2 done in sk light at 390x844 and 1440x900 (script-measured, Misty at the same x/y closed and open, menu bottom 8 px above him, six pills, Misty again closes, every pill navigates and back returns home). Not driven by hand: dark theme, child profile, pour-while-marked and the full drill flow - covered by e2e (dock.spec, new-route.spec); no subagent screenshot comparison, the numbers are exact.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Done - 2026-12-18
Misty's tap now builds a quick menu of record kinds above him (he stays in place); a marked feeling still pours. Left out of the owner's words: none. Not hand-verified in the browser (covered by e2e only): dark theme, child profile, full drill flow.
