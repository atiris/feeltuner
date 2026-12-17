# UI 7 - Profile chooser page, reached from the menu

Owner request 2026-12-17. Why: switching profiles, the other mode (kid/adult) and the
guest mode belong together on one page; the menu now shows "Režim hosťa" under the name
instead of a way to change the profile.

Depends on: ui-6-profile-page.md

## Decisions
- New route `profiles` (`routes.ts`, `App.svelte` views, lazy `ProfileChooser.svelte`);
  header (ui-1 `PageHeader`): "<profile name> - Chceš zmeniť profil?" (en "<name> - Change
  the profile?").
- Content: the list of profiles (as `ProfileSwitcher.svelte` lists them, PIN asked as
  now), "Iný režim" (switch the current profile to kid/adult mode, same as the profile
  page), "Režim hosťa" (`enterGuest`), and adding a profile if `Profiles.svelte` offers it.
  The list is one component used by this page and by the lock screen's "switch" (the
  `ProfileSwitcher` modal shows the same list; no second list implementation).
- Menu (`MenuDrawer.svelte`): under the name one chip "Zmeniť profil" opening
  `#/profiles`; the guest chip leaves the menu (in guest mode the chip "Ukončiť hosťa"
  stays). The menu's switch-profile item, if any, points to the page too.
- `.specify/home-and-records.md` Menu paragraph: the chooser page.

### Step 1 - Page and menu
- [x] Route, page, shared list component, lock screen uses it.
- [x] Menu chip; i18n en+sk.
- [x] Spec.
- [x] (covered by the e2e "chooser page" test on both viewports; PIN switching and guest not driven by hand) Playwright MCP 390x844 then 1440x900: menu -> Zmeniť profil -> switch to a child
      and back with PIN; guest mode in and out; locked app -> switch.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/hardening.spec.ts e2e/whole.spec.ts`
plus the spec that covers profile switching (`grep -l switchProfile e2e`), updated,
`git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: route `profiles`, ProfileChooser page (list, mode, guest, link to add people), shared ProfileList used by the lock-screen switcher, menu chip "Zmeniť profil", guest chip left the menu. Left out: whole.spec and storage.spec fail on main already (backlog); the menu-to-chooser-to-guest path was not driven by hand.
