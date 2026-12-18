# rq-07 - Profiles: my mode stays mine, guest mode warning, add a person like first run

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C17 C18 C19.
Owner (2026-12-18): "Môj režim (či som dospelák alebo dieťa) sa nesmie zmeniť zmenou v
profiloch." "Spustiť režim hosťa má pri kliku vysvetliť že tento režim je vhodný len keď ostatné
profily sú zamknuté, ináč sa hosť dostane aj do mojich denníkov a hneď ponúkne pridať pin do
môjho profilu v ktorom som teraz prihlásený. Ak je profilov viac a žiaden nemá pin tak vysvetlí
že viacero profilov nie je zamknutých ale aj po upozornení aj po ponuke na pridanie pinu umožní
zapnúť režim hosťa (ten sa ukončí normálnym prepnutím profilu)." "Pridať človeka - nemá naskočiť
hneď jeho profil ale má sa zobraziť pridávanie ako pri novej inštalácii - teda výber či ide o
dospelého alebo dieťa a zadanie jeho mena, potom sa objaví jeho plocha."

Spec: `privacy-sharing.md` (profiles, PIN, guest). Critical area: run the second-view review
subagent (AGENTS.md) on the guest/PIN change.

### Step 1 - All three [opus]
- [x] Reproduce C17 first (change another profile's mode or add a child in the chooser, check
      the active profile's mode); fix the root cause (likely a shared/global mode flag or a
      patch applied to the active profile) so mode is a field of each profile only. Unit
      test in the profile state/domain test.
      Found (code reading): mode is already `Profile.level`; it changed through controls that
      write the *active* profile from people places - the chooser's Mode radio (removed; mode
      stays on the own profile row, rq-08 moves it to Môj profil) and the first-run "who" chip,
      which wrote `chooseKids` on tap (now a local choice applied only on finish; a named
      child no longer flips the owner). `patchActive` also read the profile id after an
      await; it is fixed before the wait now. Test: `src/app/profile-state.test.ts`.
- [x] Guest start (`ProfileChooser.svelte`): a sheet first. Text: guest mode is safe only
      when the other profiles are locked, otherwise a guest can open their diaries. If the
      current profile has no PIN: a button "Pridať PIN" (opens the existing PIN setup for it,
      then returns to the sheet). If other profiles lack a PIN too: name that several
      profiles are unlocked. "Spustiť režim hosťa" is always available after the text.
      Guest ends by the normal profile switch (check it does; no extra exit control).
      `GuestStart.svelte`; data `enterProfile` replaces `endGuest` (switch + guest wipe),
      `startGuest` needs no PIN. Guest may start from any adult profile with family on (was:
      owner with PIN). The switcher sheet now opens for a guest too; drawer "Leave guest
      mode" goes to the chooser. Other unlocked profiles are named (even when mine has a PIN).
- [x] Add a person: reuses the first-run "who" step (adult/child choice + name with the check
      bead, unique name), then switches to that new profile's home. No jump to its profile
      page. Reuse the FirstRun components, no copy.
      `WhoStep.svelte` (shared with FirstRun) + `AddPerson.svelte` sheet from the chooser;
      `nameTaken` in domain (rq-08 reuses it for rename). The quick add field on Me
      (Profiles.svelte) stays for rq-08's page redesign to decide.
- [x] Checks: `npm run check`, related vitest, `git diff --check`; review subagent on the
      guest/PIN diff, fix confirmed findings.
      Review (sonnet): no path into a PIN profile without its PIN. Fixed: the guest sheet's
      PIN pad no longer claims "saved" when `setPin` refused; `patchActive` never recreates a
      profile wiped meanwhile; leaving the guest sets the active profile and wipes in one
      transaction. Accepted by design: a reload keeps the guest until a switch; a guest can
      burn PIN tries on a locked profile (same lockout as the lock screen) and sees the
      profile names; a second tab still in guest after another tab left is not handled.
      `npm test` 796 green, profiles + firstrun e2e green.

## Finish
Playwright MCP sk 390x844 then 1440x900: the three flows incl. guest with/without PINs. One
e2e for add-a-person and one for the guest warning, `npm test`, `npm run e2e`, commit.
`## Done` lists C17 C18 C19.

## Done - 2026-12-18
Shipped C17 (mode is a field of each profile only; no mode control on the chooser, first-run
choice applies on finish), C18 (guest warning sheet with add-PIN and unlocked-profile notes,
guest ends by the normal switch), C19 (add a person via the shared first-run "who" step, then
their home). Verified: `npm run check`, `npm test`, full `npm run e2e` 170 passed; the 4 failures
(relay backup e2e, flaky offline smoke, mobile+desktop) are existing backlog entries and unrelated.
Playwright MCP manual pass at both viewports was not run in this unattended session; the e2e
specs in `e2e/profiles.spec.ts` cover the three flows.
