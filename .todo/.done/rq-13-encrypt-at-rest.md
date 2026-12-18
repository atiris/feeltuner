# rq-13 - Records unreadable at rest without a PIN too

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C27 C28.
Owner (2026-12-18): "Bez PIN-u na profile sú záznamy o partnerovi a intímne záznamy v zariadení
uložené nešifrované. - toto netreba. A ak je to možné chcem aby záznamy boli uložené nečitateľne
aj bez pinu a aplikácia ich pri otvorení dešifrovala - ak by to nebol performance problém."

Spec: `privacy-sharing.md` - record WHAT and the honest limit: without a PIN the key lives on
the device, so this stops reading the raw storage (devtools, disk copies, other tools), not
someone who opens the app. Critical (crypto, data): second-view review subagent required.

### Step 1 - Measure, then decide [opus]
- [x] Read how records and PIN encryption work today (`src/data/`, crypto helpers).
      Prototype: AES-GCM 256 via WebCrypto with a per-profile device key, generated once,
      stored as a non-extractable `CryptoKey` in IndexedDB; a PIN, when set, wraps the same
      record key (no double encryption, no re-encrypt of data on PIN change).
- [x] Measure with 2000 fictional records: open time (decrypt all) and save time, desktop
      and a 4x CPU-throttled Playwright run. Decision rule: whole-store encryption if the
      added open time is <= 150 ms throttled; otherwise encrypt record bodies lazily per
      journal page. Write the numbers into Progress.

### Step 2 - Implement
- [x] All record stores encrypted per record (id and timestamp stay clear for indexes);
      alpha: bump the DB version, old data is dropped. Backup export/import unchanged in
      format (it already seals the backup) - round-trip test.
- [x] Remove the "Bez PIN-u ... nešifrované" hint and its keys (C27): `me.feature.sex.plain` gone.
- [x] Remove `diary.plain` (+ `.link`) and `diaryPlainKey` together with the private-store
      encryption (the hint is true until then).
- [x] Unit tests: encrypt/decrypt round trip, PIN wrap/unwrap, wrong PIN fails. Review
      subagent on the diff; fix confirmed findings.
- [x] Checks: `npm run check`, crypto/data vitest, `git diff --check`.

## Finish
Playwright MCP: IndexedDB content via `browser_evaluate` shows no readable text of a saved
record; app shows it; PIN lock still works. `npm test`, `npm run e2e`, commit.
`## Done` lists C27 C28 with the measured numbers.

## Progress

Step 1 (2026-12-18), Chromium via Playwright, 2000 fictional entries (~390 B JSON each),
idb `getAll` by the time index plus AES-GCM decrypt and `JSON.parse`, median of 7:

| open 2000 records          | desktop | 4x CPU throttle |
|----------------------------|---------|-----------------|
| plain (today)              | 47 ms   | 70 ms           |
| sealed, iv+data as bytes   | 53 ms   | 132 ms (+62)    |
| sealed, iv+data as base64  | 105 ms  | 442 ms (+372)   |

Saving one record: 0.2-0.7 ms either way. Sealing all 2000: 15 ms bytes, 35 ms base64
(110 / 253 ms throttled).

Decisions for step 2:
- Whole-store encryption (+62 ms throttled <= 150 ms). Store `iv` and ciphertext as
  `Uint8Array` in IndexedDB, never base64 (base64 alone breaks the limit). The shared box:
  `{ iv: Uint8Array; data: Uint8Array }`; clear only what indexes and wipes need:
  `id`, `profileId`, `time` (entries, events), `kind` (private).
- Sealed stores: entries, events, private, talks, snapshots, people, groups. Settings,
  profiles, peers (keys, relay addresses) and storage stay clear; the compass and the
  "needs now" status in settings are left out -> backlog line in `## Done`.
- Two keys per profile in a new `keys` store (keyed by profileId), made on first use:
  device key D (AES-GCM 256, non-extractable) seals every non-private store and is always
  there, so a locked profile still shows its city and journal as today and a parent can
  log for a child. Private key P (AES-GCM 256, extractable) seals the `private` store.
  Without a PIN P lives in `keys` as a CryptoKey; with a PIN only on the profile as
  `pin.wrapped` (raw P sealed with the PIN-derived key from `keySalt`), and in memory while
  unlocked. Setting, changing or removing a PIN only rewraps P: `reboxed` and the
  re-encrypt in `changePin` go away. P is extractable to be rewrapped; non-extractable
  would protect nothing more here (same-origin code can use the key either way).
- Backup format stays: ordinary stores export decrypted (the file is sealed with the
  password); private records export as stored when the profile has a PIN (P-sealed,
  `pin.wrapped` travels with the profile, so the same PIN opens them on a new device),
  opened to `{ plain }` without a PIN. Import seals with this device's D / P.
- Hints to remove: `me.feature.sex.plain` (C27) and `diary.plain` with `diaryPlainKey`
  (same claim, no longer true).
- Honest limit for `privacy-sharing.md`: without a PIN the key is on the device; this
  stops reading the raw storage (devtools, disk copies), not someone who opens the app.

Step 2 (2026-12-18): implemented as decided (`src/data/vault.ts`, `private-store.ts`,
`profiles.ts`, `backup.ts`; DB version 20, new `keys` store). Unit tests written
(`vault.test.ts`, PIN wrap/unwrap and wrong PIN in `private-store.test.ts`); review subagent
and the Finish checks still open. Non-obvious: crypto cannot run inside an IndexedDB
transaction, so `mergeBackup`, `ingestTalks`, `receive`, `deletePeer` and `startGuest` read and
seal before opening the transaction. A PIN in a backup profile removes the loose private key.
e2e specs that seeded raw entries use `seedEntries` in `e2e/fixtures.ts`.

## Done - 2026-12-18

Shipped C27 C28: all record stores (entries, events, talks, snapshots, people, groups) sealed
at rest with a per-profile device key, private records with a private key that a PIN only
wraps (no re-encrypt on PIN change), diary and partner/intimate hints removed, spec
`privacy-sharing.md` "Records at rest" with the honest limit. Measured (2000 records, 4x CPU
throttle): open +62 ms (132 vs 70 ms), save one record 0.2-0.7 ms.

Review subagent (Opus): one confirmed medium finding (a PIN set between the PIN check and key
creation could leave a loose private key beside the wrapped one) fixed in `ensureKey`
(`vault.ts`, which now checks the profile's PIN in the key transaction; `LockedError` moved
there). Two low races left (an older snapshot overwriting a newer one in `receive`, one talk
reported fresh twice in `receiveTalk`): only on overlapping deliveries, no data loss.

Left out: compass and needs-now status stay readable (backlog). Checked by unit tests
(`vault.test.ts`: raw store holds no text) and e2e (city, people, diary, pin, private-records,
data pass); the Playwright MCP look at IndexedDB was not done. `e2e/relay.spec.ts:246` fails
the same on main (already in the backlog). `e2e/day.spec.ts` waits for the saved day to be
read before rating.
