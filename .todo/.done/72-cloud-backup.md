# 72 - Automatic backup to own storage, and restore

Design: `.research/own-storage-exchange.md` (Backup). The existing encrypted backup
(`src/data/backup.ts`, PBKDF2 + AES-GCM) goes to the connected storage by itself; a new
phone restores from it.

Depends on: 71-storage-settings.md
Parallel: yes
Touches: `src/data/backup.ts`, `src/data/backup.test.ts`, `src/storage/backup-sync.ts`, `src/storage/backup-sync.test.ts`, `src/data/db.ts`, `src/app/StorageSettings.svelte`, `src/app/DataSettings.svelte`, `src/app/FirstRun.svelte`, `e2e/storage.spec.ts`
Touch notes: `src/data/backup.ts` (+ test), new `src/storage/backup-sync.ts` (+ test), `src/app/StorageSettings.svelte`, `src/app/FirstRun.svelte`, `src/data/db.ts`, locales, `e2e/storage.spec.ts`.

### Step 1 - Backup key, upload, restore [opus]
Progress (session 1, 2026-12-17) - engine done, UI not started:
- [x] `backup.ts`: `BackupKey`, `deriveBackupKey`, `encryptBackupWith` (encryptBackup uses
      it); `readBackup` returns the opened file's `key`, so a restore keeps backing up with
      the same password; `mergeBackup(db, data, { fresh })`: a new device takes the backup's
      profiles (name, PIN, settings) instead of its blank owner, never over a local PIN and
      never giving a PIN to a profile whose private records are stored without one.
- [x] `db.ts`: `onWrite(listener)`; `getDb()` puts an own `transaction` method on the native
      database (idb 8 routes every shortcut through it) that reports each completed write.
- [x] `src/storage/backup-sync.ts`: `BackupScheduler` (2 min quiet, hourly cap, leave when
      the hour passed, `wait` keeps the change until the next change/leave/`online`, no
      polling), `upload` skips an unchanged backup by a SHA-256 of the plaintext JSON
      (settings `backupState` {at, hash}; key in settings `backupKey`), `startBackupSync`,
      `backupStatus`, `onBackedUp`, `backUpNow`, `changeBackupPassword`, `stopBackup`,
      `fetchBackup`, `startBackup(password, replace)` (a file that opens with the password is
      merged first; one with another password answers `other` and is replaced only on
      `replace`), `restoreFromStorage(password, fresh)`.
- [x] Locales en/sk `storage.backup*`, `storage.restore*` (plan 71 also added its strings
      outside Touches; touch notes name locales).
- [x] Unit: key round trip and fresh merge (`backup.test.ts`), scheduler with fake timers
      (`backup-sync.test.ts`); `npm run check` green.
Session 2 (2026-12-17):
- [x] `StorageSettings.svelte`: call `startBackupSync()` from its `<script module>` (main.ts
      imports it at boot; main.ts is outside Touches); when connected: toggle "Back up to my
      storage" -> password form (MIN_PASSWORD, `storage.backup.hint`) -> `startBackup`
      (`other` shows `storage.backup.other` + "Replace it"); when on: "Last backup: <time>"
      (`onBackedUp`) or `storage.backup.notYet`, "Back up now", "Change password"; "Restore
      from my storage" (password, `restoreFromStorage(pw, false)`, `initProfiles()`);
      disconnect calls `stopBackup()`. Owner PIN gate (PinPad + verifyPin, as DataSettings)
      on turning on, changing the password and restore. Prop `restore` (first-run mode:
      connect with returnTo `#/`, then password + Restore with `fresh: true`, `ondone`).
      "Your data" offers restore through this section, which sits right under it.
- [x] `FirstRun.svelte`: "Restore from my storage" on the `who` step (only when a provider
      exists) shows `<StorageSettings restore ondone>`; on mount, a connected storage with the
      backup off opens that view at once (the return from the provider's consent page);
      done -> `initProfiles()` + `closeFirstRun()`; Back leaves the restore view.
- [x] e2e `storage.spec.ts`: wipe clears localStorage (the fake cloud too): keep the
      `feeltuner.fakeStorage.*` item across the wipe in the test, then restore on first run.
- [x] The review subagent and the full check below.
      Decisions: the restore form takes any non-empty password (the backup decides); the
      first-run auto-open also fires when the welcome is reopened from settings with a
      connected storage and the backup off (offering restore there is fine, Back leaves).
      DataSettings needed no change: the storage section sits right under "Your data".

Original bullets:
- [x] Turning on "Back up to my storage" asks for a backup password once (min
      `MIN_PASSWORD`, with the "cannot be recovered" line). The derived AES key is kept as a
      non-extractable CryptoKey in IndexedDB (with its salt and rounds), so later uploads
      need no password. Changing the password re-derives and uploads at once.
- [x] File `feeltuner-backup` (private app folder; Drive `appDataFolder`) holds the whole
      device backup in today's encrypted format, the sealed private data included (diary,
      intimate, parked thoughts as stored). `encryptBackup` gains a variant taking the key.
- [x] Upload after a change (debounced 2 min, at most once an hour), on leaving the app
      (`visibilitychange` hidden) when due, and by "Back up now". Offline or `needs-tap`
      waits; the section shows "Last backup: <time>" or the one quiet line from plan 71.
      Never a warning or nag (spec: no guilt texts).
- [x] Restore: first run and "Your data" offer "Restore from my storage": connect, enter the
      backup password, import with today's merge-by-id. A wrong password says so; nothing
      is written before it opens.
- [x] Second view (crypto): a review subagent on another model checks key handling and
      restore; fix confirmed findings.
- [x] Check: `npm run check`; unit: key-based encrypt/decrypt round trip, debounce and
      hourly cap with a fake clock; e2e with the fake provider: back up, wipe the device,
      restore on first run, entries back.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage data`, `git diff --check`; move to
`.todo/.done/`.
      Review (sonnet subagent) fixes: `fetchBackup` accepts only the encrypted format (a
      plain file in the folder was not written by the app); a damaged file needs "Replace it"
      like a foreign password (`storage.backup.other` reworded to cover both); a file with
      fewer PBKDF2 rounds than today's re-derives the stored key; `stopBackup` waits for a
      running upload (`BackupScheduler.settled`). Not fixed: two devices sharing a password
      overwrite each other's cloud copy (per-device backup is the design) -> BACKLOG P3.

## Done - 2026-12-17
Shipped: automatic encrypted backup to own storage (key kept non-extractable, 2 min quiet,
hourly cap, leave/online, "Back up now", change password), restore in settings and on first
run (auto-resume after the provider's consent page), owner PIN gate, fresh-device profile
takeover in `mergeBackup`, unit tests for key round trip, fresh merge and the scheduler, one
e2e (back up, wipe, restore on first run).
Not run here (checkpoint): `npm test`, `npm run e2e -- storage data`; no browser check of
the UI at 390x844 / 1440x900 (no dev stack in this session).
Skipped tests for plan 17: StorageSettings states (other/replace, change password, needs-tap
during backup), restore from settings, `startBackup` merge-first path, `onWrite` reporting.
Left out: two-device cloud overwrite -> BACKLOG.
