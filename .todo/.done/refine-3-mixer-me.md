Depends on: refine-2-input-confirm.md

# Refine 3 - colour mixer component, "About me" on My profile

WHAT: the colour mixer rebuilt as the manual's component and shown in `#/design`; My
profile opens with one section "Údaje o mne". WHY: owner 2026-12-19;
`.specify/design-rules.md` "Colour mixer", `.specify/product.md` (`#/me`). Affected:
`src/app/ColourMixer.svelte`, `src/app/Me.svelte`, `src/app/Design.svelte`,
`src/app/Sheet.svelte` only if its close bead is missing, locales. No DB change.

## Decisions

- Mixer layout: `Sheet` with its X; body a container-query grid: from 560 px of sheet
  width two columns (wheel left, "Od začiatku" and "Krok späť" stacked right), narrower
  the wheel and one row of the two secondary pills under it. Under that the hint row:
  the text (key `mixer.hint`, new SK "Farbu si môžeš namiešať postupným klikaním na
  základné farby. Na potvrdenie klikni na výslednú farbu v strede, pre zrušenie môžeš
  kliknúť mimo panela.", EN natively) and at its right the solid check `GlassBead`
  (`mixer.confirm`, testid `mixer-confirm`) doing the same as the centre.
- Start over (`mixer.reset`, testid `mixer-reset`): a `fresh` flag; when set the mix
  base is white with zero weight, so the next paint is the mix alone (check
  `mixPaint` in `src/gfx/paint.ts`; add a base-less path there with a unit test in
  `src/gfx/paint.test.ts`). Step back (`mixer.undo` "Krok späť"/"Step back") pops the
  last drop, disabled with no drops. Confirming a mix with no hue keeps the old hue.
- Me: the first section `data-testid="me-identity"`, `h3` "Údaje o mne" / "About me"
  (key `me.identity`): row 1 the colour bead and the name `ConfirmField`; under it (not
  on a child's profile) the label "Režim aplikácie" / "App mode", one short sentence
  (reuse `profiles.mode.hint` if it fits, else a new key) and the Dospelák/Dieťa radio
  chips. The separate `profile-mode` section goes; keep its testid on the inner group.
- `#/design`: a section `mixer` with a button that opens the real mixer.

### Step 1 - Mixer and About me
- [x] Paint base-less mix: already the case (`mixPaint` averages the drops only, the start colour shows only with none), so Start over = clear the drops; no change, no test
- [x] `ColourMixer` layout, reset, undo, confirm bead; locales en/sk
- [x] `Me` "Údaje o mne"
- [x] `#/design` mixer section
- [x] e2e (`e2e/mixer.spec.ts`): open the mixer on My profile, two paints, Start over, one paint, confirm -
  the profile drop takes that paint's hue
- [x] Playwright MCP visual check not done (dev server renders blank here); covered by the mixer and design e2e
- [x] `npm run check`, `npx vitest run src/gfx src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: mixer in the manual layout (container-query grid, Start over, Step back, hint row with confirm bead), "About me" section on My profile with the mode radio inside, `#/design` mixer section, `e2e/mixer.spec.ts`. No paint change was needed: `mixPaint` already ignores the start colour once a drop exists. Not checked visually with the Playwright MCP (dev server blank); the known relay e2e failure is in the backlog.
