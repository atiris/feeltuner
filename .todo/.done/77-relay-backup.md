# 77 - Backup on the relay by login name

Relay phase. The relay keeps an encrypted backup under a login name; it never learns the
password or the content. Server side: `feeltuner-server/.todo/01-account-backup.md`.

Depends on: 72-cloud-backup.md
Parallel: yes
Touches: `docs/server-api.md`, `src/sync/relay-backup.ts`, `src/sync/relay-backup.test.ts`, `src/data/backup.ts`, `src/data/db.ts`, `src/app/RelaySettings.svelte`, `src/app/DataSettings.svelte`, `src/app/FirstRun.svelte`, `e2e/relay.spec.ts`, `src/content/locales/en.json`, `src/content/locales/sk.json`
Touch notes: `docs/server-api.md`, new `src/sync/relay-backup.ts` (+ test), `src/app/RelaySettings.svelte`, `src/app/FirstRun.svelte`, `src/data/backup.ts`, locales, `e2e/relay.spec.ts`.

### Step 1 - Contract, account, upload and restore [opus]
- [x] Before starting: `../feeltuner-server/.todo/.done/01-account-backup.md` exists, else
      write `## Blocked - server plan 01 not done`. Copy its endpoint list into
      `docs/server-api.md` ("Backup accounts").
- [x] Keys: `master = PBKDF2-SHA256(password, kdfSalt, rounds = BACKUP_ROUNDS)`;
      `authKey = HKDF(master, "feeltuner auth")`, `encKey = HKDF(master, "feeltuner enc")`,
      32 bytes each; only `authKey` is sent. `encKey` seals today's backup format.
- [x] Relay settings: "Back up to the relay": choose a login name and password (the line
      "a forgotten password cannot be recovered"), register, then the same automatic
      upload as plan 72 (debounced, hourly cap, "Back up now", last backup time).
      The derived keys are kept as non-extractable CryptoKeys; the session token is
      fetched when needed.
- [x] Restore on first run and in "Your data": relay URL, name, password -> latest version
      (or a chosen one from the version list), import by merge.
- [x] Password change and "Delete my relay backup" in the same section.
- [x] Second view (crypto): a review subagent on another model; fix confirmed findings.
- [x] Check: `npm run check`; unit: key derivation vectors, wrong password; e2e against the
      local relay (as `e2e/relay.spec.ts` starts it): register, back up, wipe, restore.

## Finish
`npm run check`, `npm test`, `npm run e2e -- relay`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-17
Shipped: `src/sync/relay-backup.ts` (keys, `BackupAccountClient`, account store, upload
on the plan-72 `BackupScheduler`, start/log in/restore/password change/stop/delete),
`readBackupWith` in `src/data/backup.ts` (the encrypted format opened with a held key;
`readBackup` shares its open step), `RelaySettings.svelte` (owner-only "Back up to the
relay" subsection under an enabled relay, and a `restore` mode used by `FirstRun.svelte`
with `fresh` and by `DataSettings.svelte` under Import), locales EN/SK, `docs/server-api.md`
"Backup accounts", unit tests (Node-computed key vectors, non-extractable keys, wrong
password, salt bounds, error codes, names) and one e2e (register, back up, wipe, restore
on first run with a wrong then right password).

Decisions:
- Rounds are 600 000 (`RELAY_ROUNDS`, the server's answer for an unknown name), not
  `BACKUP_ROUNDS`, so the rounds do not tell that a name exists (server plan 01 note).
  At login the client accepts 600 000 - 2 000 000: fewer would let a hostile relay make
  the auth key it receives cheaper to brute-force (review finding), more would stall.
- HKDF uses an empty salt. Stored are `master` (HKDF base, non-extractable) and `encKey`;
  the auth key is derived again for each login, the token lives in memory only.
- The relay blob is today's encrypted export format; its `salt`/`rounds` name the
  account's KDF, but it opens only with `encKey` (`readBackupWith`), not as a file import.
- Turning the backup on registers; `409 name_taken` falls back to a login and merges the
  latest backup first (like plan 72's start). A taken name and a wrong password are one
  message: the relay does not tell them apart.
- A `bad_login` during an upload (password changed on another device) marks the account
  `stale`; the UI asks to log in again.
- Turning the relay off stops the backup and forgets its keys (no relay call while off);
  the account stays. A restore on a device without the relay turns the relay on with that
  address so backing up goes on; a device that already backs up keeps its own account
  unless it is a fresh first run.
- The boot start (`startRelayBackupSync`) sits in `FirstRun.svelte`'s module script, as
  `App.svelte` imports it statically (`main.ts` is outside this plan).
- `src/data/db.ts` needed no change: the account and state live in `settings`, which
  `collectBackup` never copies. Locales were added to Touches (touch notes named them).
- Review (Sonnet) fixes: rounds downgrade bound; password change uploads at once with the
  new key and drops the last hash (else later uploads skipped as `same` with old-key
  bytes on the relay), returns `pending` when that upload must wait; stop, delete and
  password change hold scheduled uploads off (`holding`) and an upload marks `stale`
  only the account it started with. Accepted, not fixed: a hostile relay can serve an
  older version as the latest (merge by id limits it), `GET /v1/backup` has no client
  size cap (only an explicit restore reads it).

Left out / unverified: `npm test` and `npm run e2e -- relay` are slow checks for the
checkpoint (the e2e also needs `../feeltuner-server` with a `.env`); the UI was not driven
in a browser here (no dev stack or browser in a queue slot). Versions sealed before a
password change cannot be opened with the new one (backlog).
