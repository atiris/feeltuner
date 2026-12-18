# ow-14 - Body: the same double figure in "Cítiš to niekde v tele?"

Owner (2026-12-18, verbatim): "Taká istá "dvojpostava" má byť aj na paneli zapísanej
emócie ktorý sa pýta "Cítiš to niekde v tele?" - samostatný plán, ktorý to spraví dobre a
všade jednotne!"

Spec: `.specify/home-and-records.md` (Body page: one body component everywhere, children
included). Built pieces: `BodyMarker.svelte` (ow-11), `BodySpotPanel.svelte` (ow-12), the
`#/body` wiring (ow-13) as the model to copy.

Depends on: ow-13-body-page.md

Touches: `src/app/BodyAfter.svelte`, `src/app/Composer.svelte` (body step only),
`src/app/EntrySheet.svelte`, delete `src/app/BodyMap.svelte`, `src/app/BodyFigure.svelte`,
`src/app/body-figure.ts`, `e2e/composer.spec.ts`, `e2e/journal.spec.ts`

### Step 1 - One figure everywhere
- [x] `BodyAfter` (home after-log "Cítiš to niekde v tele?"), the composer's body step and
      `EntrySheet` (edit an entry's body marks) use `BodyMarker` + `BodySpotPanel` exactly
      as `#/body` does; the logged feeling is pre-picked in the panel's feelings.
      In a sheet the figure scales to the sheet width, both figures always visible.
- [x] Kids: the same double figure; the panel shows `KID_SENSATIONS` and core feelings.
- [x] Delete `BodyMap.svelte`, the old `BodyFigure.svelte` and `body-figure.ts`; grep that
      nothing imports them. Strike their lines in design-rules `## Inventory`.
- [x] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`,
      `npx playwright test e2e/composer.spec.ts e2e/journal.spec.ts e2e/home.spec.ts`.
      Decisions: new shared `BodyEditor.svelte` (figure + whole chip + `BodySpotPanel`) used by
      all three; `body-names.ts` holds the spot names shared with `BodyPage`; `regionFill`
      moved into `BodyMarker`; `hue` props of `AfterLog`/`BodyAfter` dropped (unused).
      Journal label now lists the pre-picked feeling ("chest tightness, Worry").

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, 390x844 then 1440x900, in light standard
      and dark standard (`.specify/themes.md`): log Strach from
      home -> "Cítiš to niekde v tele?" shows the double figure; tap a region, the panel
      matches `#/body`'s; save. Same in the composer and when editing the entry in the
      journal, and once as a child profile. Screenshots to `.playwright-mcp/ow-14/`; a
      sonnet subagent compares them with `.playwright-mcp/ow-13/` and confirms in text
      "všade jednotne". Done only then.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Done - 2026-12-18
Shipped: one `BodyEditor` (double figure, whole-body chip, `BodySpotPanel`) in the home
after-log, the composer body step, the entry sheet and the child's after-log; the logged
feelings are pre-picked on a new mark; a child's panel lists only the core feelings
(`basicIds('kid')`) and `KID_SENSATIONS`. `BodyMap`, `BodyFigure`, `body-figure.ts` deleted.
Verified with Playwright (sk, 390x844 and 1440x900, light and dark standard; screenshots in
`.playwright-mcp/ow-14/`, not committed): same figure and panel everywhere, no console
errors; a sonnet subagent found the 1440 composer figure oversized, fixed with a 30rem max
width on the editor and re-checked. The child run used the sk labels too.
Owner sentence left out: none. Full `npm run e2e`: only the known flaky offline smoke test
and the known theme-reload test (both in BACKLOG) failed; both pass or are tracked.
