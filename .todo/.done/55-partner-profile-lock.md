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
Design decided (first session of step 2; only `RELATIONSHIP_NEEDS`, `cleanRelationshipNeeds`,
`RELATIONSHIP_NEEDS_MAX` in `src/domain/share.ts` are written so far):
- Partner and intimate records are NOT `Entry` rows: new `src/domain/partner.ts`
  (`PartnerEntry`: id, time, miss, give, atmosphere?, feelings) and a rewritten
  `src/domain/intimate.ts` (`IntimateEntry`: id, time, desire?, activity?, satisfaction?;
  the old scales and note go) live in the `private` store (`PRIVATE_KINDS` += `partner`,
  `data/partner.ts` like `data/intimate.ts`). Drop `partner` from `ENTRY_KINDS`;
  `RecordKind` = entry kinds + `partner` + `intimate` (drop its `satisfies EntryKind`);
  `offeredKinds` adds them only for an adult non-guest, `intimate` only with record sex.
- "Record sex": `FEATURES` `intimate` -> `sex`, the one opt-in feature: `Profile.on?:
  Feature[]` (the others stay opt-out in `off`); `featureOn` knows both; backup
  `cleanProfile` keeps `on` and `off` (it drops `off` today). `dayAreasOf(chosen, sex)`
  filters `sex` unless on; Fine-tuning offers the day area only with sex on.
- Day area `sex`: `logDay` splits that rating into a private record (kind `daysex`, id
  `daysex:<profile>:<day>`), `openDay` merges it back; Patterns shows no sex line
  (privacy; name it in Done).
- Sharing one item: TalkBody `note` becomes `{record:'partner', miss, give}` or
  `{record:'intimate', desire?, satisfaction?, activity?}` (no text); `sealTalk` keeps no
  content; `People.svelte` renders it; the share button sits in the journal list below.
- Advice: `partnerGaps(records, now)` in `domain/partner.ts`; `SupportInput.partnerNeeds`;
  reason `partner` (add to `REASON_CODES`, `reasonHits` for the two scenarios), text
  `support.reason.partner` names the need (`{need}`); `WhatNow` loads the records (none
  while locked); never in `buildPrompt`.
- UI: `kinds/PartnerRecord.svelte` (steps miss, give, atmosphere, feelings like
  `PeopleRecord`; `composer.partner` with `picking`), `kinds/IntimateRecord.svelte`;
  `logPartner`/`logIntimate` in `record-log.ts`; no reward, no drop mood; a collapsible
  list of private records (delete, share) at the top of `JournalEntries`, reloaded when
  the composer closes. Remove `Intimate.svelte`, route `intimate`, the `ShareSettings`
  link, `intimate.*` keys; `data.diary` text says private records.
- Two sessions: 2a = domain, data, advice, feature switch, sharing wire, removal of the
  old view, unit tests; 2b = composer UI, journal list, day area, e2e, Playwright check,
  specs, review subagent. Mark each bullet below when its part is done.
- **2a done** (npm run check and all unit tests green): `domain/partner.ts`,
  rewritten `domain/intimate.ts`, `data/partner.ts`, `data/daysex.ts`, `PRIVATE_KINDS` =
  intimate, partner, daysex; `ENTRY_KINDS` lost `partner`; `RECORD_KINDS` and
  `offeredKinds(kid, sandbox, guest, sex)`; `Profile.on` + `hasFeature` +
  `OPT_IN_FEATURES`, backup keeps `on`/`off`; `dayAreasOf(chosen, sex)`,
  `offeredDayAreas(sex)`; `logDay` splits the sex rating into `daysex`, `openDay` merges it
  back (Patterns shows no sex line); `logPartner`/`logIntimate` in `record-log.ts`;
  TalkBody `note` -> `{type:'record', record:'partner'|'intimate', ...}` (no text),
  `People.svelte` renders it; `partnerGaps`, `SupportInput.partnerNeeds`, reason `partner`
  (ranked above `area`), `WhatNow` loads the records, `SupportCards` names the need; locales
  (`relneed.*` + gloss, `me.feature.sex*`, `people.record*`, `log.partner/intimate`,
  `composer.kind.partner/intimate`); `Intimate.svelte`, route, `ShareSettings` link,
  `e2e/intimate.spec.ts` and the diary note half of the relay e2e removed; `wipeIntimate`
  dropped (nothing used it). Decisions: the reason hit applies to any scenario whose
  triggers name the `partner` area, not to two hard-coded ids; `partnerGaps` ties break in
  canonical need order.
- **2b done**: composer steps (`PartnerRecord`, `IntimateRecord`, `composer.partner`/`intimate`), `PrivateRecords.svelte` (collapsed list at the top of the journal, delete, one-item share to relay-reachable peers, cleared while locked), relay + private-records e2e (auto-lock via fake clock), specs. Not driven by Playwright MCP (it failed to connect); the e2e ran at the mobile and desktop projects. Pre-existing: journal.spec "long journal" fails without my change (backlog).
- [x] "Love languages" become **Relationship needs** (sk "Vzťahové potreby") in code,
      texts and specs. New set `RELATIONSHIP_NEEDS` in `src/domain/share.ts`: `words`,
      `time_together`, `touch`, `help`, `gifts_attention`, `closeness`, `romance`,
      `space`, `heard`, `fun`; sk + en labels and a one-line gloss each, written natively.
- [x] Kind `partner` (adult profiles only; hidden in kid and guest): two bead rows from
      the same set, **what would please me most** (what I miss, max 3) and **what I
      would like to give** (max 3), one tap each; optional atmosphere between us 1-5 and
      optional feelings. Nothing is required beyond one tap; Misty asks one row at a time.
- [x] Kind `intimate`, its own type in the row only with "record sex" on: desire 1-5,
      activity (none / touch / sex, existing), satisfaction 1-5, all optional.
- [x] Both kinds' data is sealed with the profile key (`private-store`); never in kid,
      guest, shared views or snapshots, never sent to a model; one item can be shared on
      purpose with the paired partner (today's intimate sharing flow, moved here).
- [x] "Record sex" also offers `sex` as a day rating area (plan 53's `dayAreas`); its
      rating follows the intimate privacy.
- [x] Advice (rules only, no model input): the same relationship need missed in 3+
      partner entries within 14 days adds a `partner` reason code to `partner_needs`
      and `partner_talk_request`, whose texts name the need. Unit test.
- [x] The `#/intimate` view and route go; old intimate data is dropped with the alpha
      DB bump. Specs: rewrite the partner and intimate passages of `product.md`,
      `privacy-sharing.md` and `home-and-records.md` (record types table: `partner` and
      `intimate` rows) to match `wellbeing.md`.
- [x] Check: e2e: turn on "record sex", log a partner entry (miss romance, give time
      together) and an intimate entry, lock by waiting (fake clock), unlock with PIN,
      both readable; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

## Done - 2026-12-16
Shipped: auto-lock and profile-key private store (step 1); partner and intimate private
records with the record-sex switch, advice reason, sharing wire (2a); composer steps, the
private list at the top of the journal (delete, share to one chosen relay-reachable peer, cleared
while locked), relay and private-records e2e, specs (2b). Review subagent (Opus) found two
issues, both fixed: a share went to every reachable peer (now one chosen), and a load running
during a lock could put the list back (epoch guard). Patterns shows no sex line (privacy).
Left for plan 17: unit tests of the composer steps, Playwright MCP check at 390x844 (MCP did not
connect; the e2e ran in the mobile and desktop projects). Backlog: failing journal e2e "long journal".
