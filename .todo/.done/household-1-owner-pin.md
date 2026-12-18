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
- [x] Domain + data: kinds, `writer`, DB version bump, owner-only PIN guards.
      Decisions: the rule is one pure `switchNeedsOwnerPin(from, to)` (entering the owner,
      leaving the guest, leaving a `writer: child` child), enforced in `enterProfile`
      (data), so every UI path (ProfileList in chooser, lock-screen switcher, menu) obeys
      it. `startGuest` returns null and `addChild(…, 'child')` / `setWriter(…, 'child')`
      refuse while the owner has no PIN. Clearing the owner PIN sets every `writer: child`
      back to `parent` in the same transaction (invariant: a child-written profile implies
      an owner PIN). FirstRun's named child is `writer: parent`.
- [x] UI (code; browser check in the Playwright bullet): AddPerson child-only (new
      `WriterChoice.svelte`, toggle before the name pill whose bead confirms), chooser
      add/guest only for the owner (`family` default on, gate kept), Me PIN card stays
      owner-only, child's Me page gets the writer toggle behind `writerPad` (owner PIN, or
      choose one first), owner's child sheet (HouseholdPeople) lost the PIN buttons and
      got the same toggle, GuestStart rewritten, ProfileList asks the owner PIN via
      `switchAsksPin`.
- [x] Backup covers children (`collectBackup` exports every non-guest profile;
      `cleanProfile` takes kinds owner/child, a PIN only for the owner, `writer` for a
      child); i18n (guest.warn/ownOpen/othersOpen/severalOpen/addPin removed;
      guest.pinEnds, profiles.writer* added; guest.ends reworded); specs
      (`privacy-sharing.md` "Profiles on one device", the profile lock line in
      `home-and-records.md`) and help `help.profiles` en+sk (new "Children" and "Backup"
      sections; guest no longer "needs your PIN to start", the owner is already in).
- [x] Second view (AGENTS.md, PIN and guest isolation): review subagent on Sonnet over
      the diff, fix the confirmed findings. Fixed: a child session could choose the first
      owner PIN through the writer toggle (`setPin` now refuses a first PIN outside the
      owner session; the child's Me shows the toggle only once the owner has a PIN);
      `addChild`/`setWriter` check the owner PIN and write in one `profiles` transaction
      (`putChild`, also no stale-record overwrite); `mergeBackup` turns imported
      `writer: child` children to `parent` when the owner here has no PIN. Accepted:
      wrong guesses in the writer pad feed the owner's lockout (the lockout guards the PIN).
- [x] Playwright MCP 390x844 then 1440x900: guest without an owner PIN asks to choose one
      (cancel starts nothing), set, guest in, leaving refuses a wrong PIN and takes the
      right one; adds Ema (child writes), switches in without a PIN, leaving asks the
      owner PIN, cancel stays in Ema. The chooser button and sheet now say "Add a child" /
      "Pridať dieťa" (`profiles.addOnMe` became `profiles.addChild`).

## Finish
`npm run check`, `npm test`, `npm run e2e` (update specs that add adult profiles or
per-profile PINs: `grep -ln "adult\|setPin\|pin-" e2e`), `git diff --check`; commit,
move to `.todo/.done/`.

## Done - 2026-12-18
Shipped: kinds owner/child/guest (adult gone, DB version bumped), owner-only PIN enforced in
the data layer (`switchNeedsOwnerPin` in `enterProfile`, first PIN only in the owner
session), child `writer` with the "Kto zapisuje?" toggle on adding, the child's page and the
owner's child sheet, guest and child-written exits by owner PIN, children in the owner's
backup (imports keep the writer invariant), specs and help en+sk, "Add a child" wording.
Verified: `npm run check`, `npm test` (813), all e2e except `relay.spec.ts:246` (the
server's pending-registration outcome, already in BACKLOG) and one load-flaky
`themes.spec.ts` run that passes alone. Skipped tests for plan 17: unit tests for
`mergeBackup` writer normalisation and the `putChild` transaction race; e2e for the
writer toggle on the child's page behind the owner PIN.
