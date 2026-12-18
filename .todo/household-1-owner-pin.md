# Household 1 - Owner, children and guest; only the owner has a PIN

Owner request 2026-12-18. Why: one device belongs to one adult. Other adult profiles
go away without replacement (alpha, only the owner uses the app); the owner adds
children and lends the device to a guest, and only the owner's PIN ends either.

## Decisions
- Profile kinds: `owner`, `child`, `guest`. `adult` is removed from `ProfileKind`, the
  add flow, `addProfile` and every branch that handles it. Alpha rule: bump the DB
  version and recreate the stores, no migration.
- PIN: only the owner profile can have one. `setPin`/`clearPin`/`needsPin`/lock screen and
  the PIN rows on `Me.svelte` exist only for the owner; a child profile never shows them.
  The private key wrapping (`data/private-store`, `data/profiles` `setPin`) stays per
  profile in code but is only ever called for `OWNER_ID`.
- New child field `writer: 'child' | 'parent'` (default `parent`). Adding a child
  (`AddPerson.svelte`, child only now): a name no other profile has, plus a toggle
  "Kto zapisuje?" - "Dieťa samo" / "Rodič za dieťa" (en "The child" / "A parent for the
  child"). The toggle is also on the child's profile page, behind the owner PIN.
- Switching into any child profile needs no PIN. Leaving a child profile whose
  `writer` is `child`, and leaving guest mode, asks for the owner PIN (`PinPad` with
  `lockOf: OWNER_ID`); leaving a `parent` child profile is a plain switch.
- Owner without a PIN: starting guest mode or saving a child with `writer: child` first
  asks to set the owner PIN (`pin.new` pad, confirm); cancelling starts nothing.
  `GuestStart.svelte` drops the "other profiles unlocked" warnings (`guest.warn`,
  `guest.ownOpen`, `guest.othersOpen`, `guest.severalOpen`, `guest.addPin` keys go) and
  says instead: "Hosťa ukončíš svojím PIN-om." / "You end guest mode with your PIN.".
- Where: adding a child and guest mode live only on the profile chooser
  (`ProfileChooser.svelte`, shown to the owner; drop the `featureOn('family')` gate only
  if it hides them from the owner by default - check `hasFeature` defaults).
- Backup: children travel in the owner's backup. Check `data/backup.ts` and the relay
  backup export every non-guest profile and its records; fix if not.
- Specs: `.specify/privacy-sharing.md` "Profiles on one device" rewritten to these rules
  (kinds, owner-only PIN, writer toggle, guest exit by owner PIN, children in the
  owner's backup); `help` article "Profiles, PIN and guest" in en+sk to match.

### Step 1 - Kinds, owner PIN, writer, guest exit [opus]
- [ ] Domain + data: kinds, `writer`, DB version bump, owner-only PIN guards.
- [ ] UI: AddPerson child-only with the writer toggle, chooser, Me page PIN rows,
      GuestStart, PIN on leaving guest and `writer: child` profiles (ProfileList, menu
      "Ukončiť hosťa", lock screen switch).
- [ ] Backup covers children; specs and help en+sk; i18n keys removed with their users.
- [ ] Second view (AGENTS.md, PIN and guest isolation): review subagent on Sonnet over
      the diff, fix the confirmed findings.
- [ ] Playwright MCP 390x844 then 1440x900: owner sets PIN, adds a child (child writes),
      switches in, leaving asks the PIN; guest in, leaving asks the PIN.

## Finish
`npm run check`, `npm test`, `npm run e2e` (update specs that add adult profiles or
per-profile PINs: `grep -ln "adult\|setPin\|pin-" e2e`), `git diff --check`; commit,
move to `.todo/.done/`.
