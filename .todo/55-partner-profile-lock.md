# 55 - Partner records and the profile auto-lock

Spec: `.specify/home-and-records.md` (Partner and sex, Profile lock). Owner: no separate
diary PIN; "record sex" is a Fine-tuning switch; the profile PIN protects everything and
locks itself after inactivity. Critical change: crypto, PIN, intimate privacy - run the
review subagent (AGENTS.md) and fix confirmed findings.

Depends on: 54-people-family-around.md
Touches: `src/domain/intimate.ts`, `src/data/intimate.ts`, `src/app/intimate-state.svelte.ts`,
`src/app/Intimate.svelte` (removed), `src/app/PinPad.svelte`, `src/app/session.svelte.ts`,
`src/app/profile-state.svelte.ts`, `src/domain/profile.ts` (`FEATURES`: `intimate` ->
`sex`), settings, `src/app/Composer.svelte`, new `src/app/kinds/PartnerRecord.svelte`,
`src/sync/` (intimate sharing), backup, locales, routes, tests, specs.

### Step 1 - Auto-lock and the key from the profile PIN [opus]
- [ ] Profile with a PIN: unlocked by the PIN once, locks after N minutes without
      input (pointer, key, touch) and after N minutes hidden; N in settings 1/5/15/60,
      default 5. Locked = the PIN pad over everything, the profile switcher reachable.
- [ ] The intimate key derives from the profile PIN at unlock (existing KDF and salt
      handling), is held in memory only, dropped on lock and on profile switch. PIN
      change re-encrypts intimate data. No PIN: intimate data unencrypted, Fine-tuning
      says so next to "record sex". Alpha: bump DB version, no migration.
- [ ] Review subagent on the diff; fix confirmed findings; crypto round-trip tests.

### Step 2 - The partner type
- [ ] Composer type `partner` (only for adult profiles; hidden in kid and guest):
      needs toward the partner (communication, closeness, touch, romance, time together,
      help, space, heard, sex when "record sex" is on), desire for closeness 1-5, and with
      "record sex": desire for sex 1-5, activity (none / touch / sex, existing), satisfaction
      1-5, the existing before/after scales; atmosphere between us 1-5; optional feelings.
- [ ] "Record sex" also offers `sex` as a day rating area (plan 53's `dayAreas`); its
      rating follows the partner type's privacy (never in shared, kid or guest views).
- [ ] The `#/intimate` view and its route go; its entries become partner entries in the
      journal behind the same rules (never in shared or child views); sharing one item
      with the paired partner keeps today's flow.
- [ ] Specs: `privacy-sharing.md` intimate passages rewritten; remove the stale backlog
      line about the long press profile hint if touched.
- [ ] Check: e2e: turn on "record sex", log a partner entry, lock by waiting (fake
      clock), unlock with PIN, entry readable; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
