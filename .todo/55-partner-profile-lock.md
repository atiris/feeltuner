# 55 - Partner and intimate records, the profile auto-lock

Spec: `.specify/home-and-records.md` (Partner and sex, Profile lock), `.specify/wellbeing.md`
(Partner: relationship needs; where they differ, wellbeing wins). Owner: no separate
diary PIN; "record sex" is a Fine-tuning switch; the profile PIN protects everything and
locks itself after inactivity. Critical change: crypto, PIN, intimate privacy - run the
review subagent (AGENTS.md) and fix confirmed findings.

Depends on: 54-people-family-around.md
Touches: `src/domain/intimate.ts`, `src/data/intimate.ts`, `src/app/intimate-state.svelte.ts`,
`src/app/Intimate.svelte` (removed), `src/app/PinPad.svelte`, `src/app/session.svelte.ts`,
`src/app/profile-state.svelte.ts`, `src/domain/profile.ts` (`FEATURES`: `intimate` ->
`sex`), `src/domain/share.ts`, `src/domain/support.ts`, settings,
`src/app/Composer.svelte`, new `src/app/kinds/PartnerRecord.svelte`, new
`src/app/kinds/IntimateRecord.svelte`, `src/sync/` (intimate sharing), backup, locales,
routes, tests, specs.

### Step 1 - Auto-lock and the key from the profile PIN [opus]
- [x] Profile with a PIN: unlocked by the PIN once, locks after N minutes without
      input (pointer, key, touch) and after N minutes hidden; N in settings 1/5/15/60,
      default 5. Locked = the PIN pad over everything, the profile switcher reachable.
      Done: `src/app/lock-state.svelte.ts`; hidden time counts as no input (one clock,
      `lastInput`), checked every 5 s and on return to visible; a reload starts locked.
      N is `Profile.lockMinutes`, chosen under Profiles for the active profile.
- [x] The private key derives from the profile PIN at unlock (existing KDF and salt
      handling), is held in memory only, dropped on lock and on profile switch. PIN
      change re-encrypts all private data. Expose it as one module
      (`src/data/private-store.ts`: `seal(profileId, data)`, `open(...)`) so the
      diary (59) and parked thoughts (62) reuse it. No PIN: private data unencrypted,
      Fine-tuning says so next to "record sex". Alpha: bump DB version, no migration.
      Done (DB 12, backup format v3): key = PBKDF2(PIN, `PinRecord.keySalt`), a salt
      separate from the hash salt (the same salt would make the stored hash the key).
      API takes `db` (data-layer convention): `seal(db, profileId, data)`,
      `open(profileId, box)`, plus `putPrivate`/`listPrivate`/`deletePrivate`; every
      private record lives in the `private` store so `setPin`/`clearPin` re-box them all
      in the PIN's transaction (records the old key cannot open are dropped). The old
      diary wrap key and its separate unlock are gone; the interim `#/intimate` view
      uses the profile key until step 2 removes it. Restore: a profile's private records
      come along only when the device has none of its own; sealed ones bring their PIN.
      The readable export never carries private records.
- [x] Review subagent on the diff; fix confirmed findings; crypto round-trip tests.
      Done (Sonnet review, no critical findings). Fixed: a backup never replaces or
      removes a PIN set on the device (only none or the identical one; it could hand an
      attacker-known PIN to the owner); a held key carries its PIN's `keySalt`
      (`ProfileKey`) and `seal`/`listPrivate` drop a stale one (PIN changed in another
      tab) instead of sealing with it; an unlock that lands after a profile switch is not
      applied; shortcuts are off while locked; a clock set back locks; PIN salts from a
      file must be base64. Tests: `private-store.test.ts` (fresh nonce, per-profile key,
      stale key), backup keeps a local PIN. Left for the backlog: AES-GCM additional data
      binding a box to its record, the `private` store keyed by id alone, the lockout
      counter inside `setPin`/`clearPin` (the UI checks with `checkPin` first). Accepted:
      a 4-digit PIN guards against a casual look, not an offline attack on a DB copy.

### Step 2 - Relationship needs, the partner and intimate types
- [ ] "Love languages" become **Relationship needs** (sk "Vzťahové potreby") in code,
      texts and specs. New set `RELATIONSHIP_NEEDS` in `src/domain/share.ts`: `words`,
      `time_together`, `touch`, `help`, `gifts_attention`, `closeness`, `romance`,
      `space`, `heard`, `fun`; sk + en labels and a one-line gloss each, written natively.
- [ ] Kind `partner` (adult profiles only; hidden in kid and guest): two bead rows from
      the same set, **what would please me most** (what I miss, max 3) and **what I
      would like to give** (max 3), one tap each; optional atmosphere between us 1-5 and
      optional feelings. Nothing is required beyond one tap; Misty asks one row at a time.
- [ ] Kind `intimate`, its own type in the row only with "record sex" on: desire 1-5,
      activity (none / touch / sex, existing), satisfaction 1-5, all optional.
- [ ] Both kinds' data is sealed with the profile key (`private-store`); never in kid,
      guest, shared views or snapshots, never sent to a model; one item can be shared on
      purpose with the paired partner (today's intimate sharing flow, moved here).
- [ ] "Record sex" also offers `sex` as a day rating area (plan 53's `dayAreas`); its
      rating follows the intimate privacy.
- [ ] Advice (rules only, no model input): the same relationship need missed in 3+
      partner entries within 14 days adds a `partner` reason code to `partner_needs`
      and `partner_talk_request`, whose texts name the need. Unit test.
- [ ] The `#/intimate` view and route go; old intimate data is dropped with the alpha
      DB bump. Specs: rewrite the partner and intimate passages of `product.md`,
      `privacy-sharing.md` and `home-and-records.md` (record types table: `partner` and
      `intimate` rows) to match `wellbeing.md`.
- [ ] Check: e2e: turn on "record sex", log a partner entry (miss romance, give time
      together) and an intimate entry, lock by waiting (fake clock), unlock with PIN,
      both readable; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
