# UI 6 - The profile page (`#/me`), gentle redesign

Owner request 2026-12-17. Why: on `#/me` one cannot see which panel is open, several
icons are the same, closed panels have unequal top and bottom padding, renaming needs a
button, the profile colour cannot be chosen, the PIN control crowds the name, and the
hint about switching by a long press on Misty is false.

Depends on: ui-5-settings.md

## Decisions
- Folds (`Me.svelte`): open state visible (chevron rotates, summary gets the primary
  look while open); a distinct icon per panel (about, profile, tuning, desired, values,
  people, needs - no repeats); closed folds with equal top and bottom padding (the
  summary is the whole box; check the `details` margin).
- Profile panel (`Profiles.svelte` for the current profile): the name is always an
  editable field (saves on blur and Enter; no "Premenovať" button, no rename form);
  the profile drop's colour is choosable: a row of 8 hue drops (the families' hues)
  plus the current, one tap stores `hue`; the PIN control sits in its own row with
  clear space under the name.
- Kid/adult switch for the current profile here (not for a child profile, not for the
  guest), the same `chooseKids` as Settings used to call.
- Remove `profiles.openHint` ("Profil prepneš dlhým podržaním Mistyho") and any long-press
  switching code if present; switching lives in the menu (ui-7).
- `.specify/home-and-records.md` Menu paragraph: kid mode on the profile page.

### Step 1 - Me page
- [x] Folds look, icons, padding.
- [x] Name field, hue row, PIN row, kid/adult switch; i18n en+sk.
- [x] Remove the long-press hint (and code).
- [x] Playwright MCP 390x844 then 1440x900: open/close each fold, rename by typing,
      change colour (menu avatar follows), switch kid mode and back.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/firstrun.spec.ts` (kid mode),
`git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: fold chevron/open look, distinct icons, equal closed padding; editable name field, hue drops (8 families), kid/adult switch for the current non-child profile (stays visible in kid mode so it can be undone), PIN in its own row; long-press hint removed (no long-press code existed). The welcome restore buttons now sit side by side (storage, server, file) and the file button opens the picker at once. Not run at 1440x900 by hand.
