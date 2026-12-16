# 72 - Automatic backup to own storage, and restore

Design: `.research/own-storage-exchange.md` (Backup). The existing encrypted backup
(`src/data/backup.ts`, PBKDF2 + AES-GCM) goes to the connected storage by itself; a new
phone restores from it.

Depends on: 71-storage-settings.md
Parallel: yes
Touches: `src/data/backup.ts`, `src/data/backup.test.ts`, `src/storage/backup-sync.ts`, `src/storage/backup-sync.test.ts`, `src/data/db.ts`, `src/app/StorageSettings.svelte`, `src/app/DataSettings.svelte`, `src/app/FirstRun.svelte`, `e2e/storage.spec.ts`
Touch notes: `src/data/backup.ts` (+ test), new `src/storage/backup-sync.ts` (+ test), `src/app/StorageSettings.svelte`, `src/app/FirstRun.svelte`, `src/data/db.ts`, locales, `e2e/storage.spec.ts`.

### Step 1 - Backup key, upload, restore [opus]
- [ ] Turning on "Back up to my storage" asks for a backup password once (min
      `MIN_PASSWORD`, with the "cannot be recovered" line). The derived AES key is kept as a
      non-extractable CryptoKey in IndexedDB (with its salt and rounds), so later uploads
      need no password. Changing the password re-derives and uploads at once.
- [ ] File `feeltuner-backup` (private app folder; Drive `appDataFolder`) holds the whole
      device backup in today's encrypted format, the sealed private data included (diary,
      intimate, parked thoughts as stored). `encryptBackup` gains a variant taking the key.
- [ ] Upload after a change (debounced 2 min, at most once an hour), on leaving the app
      (`visibilitychange` hidden) when due, and by "Back up now". Offline or `needs-tap`
      waits; the section shows "Last backup: <time>" or the one quiet line from plan 71.
      Never a warning or nag (spec: no guilt texts).
- [ ] Restore: first run and "Your data" offer "Restore from my storage": connect, enter the
      backup password, import with today's merge-by-id. A wrong password says so; nothing
      is written before it opens.
- [ ] Second view (crypto): a review subagent on another model checks key handling and
      restore; fix confirmed findings.
- [ ] Check: `npm run check`; unit: key-based encrypt/decrypt round trip, debounce and
      hourly cap with a fake clock; e2e with the fake provider: back up, wipe the device,
      restore on first run, entries back.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage data`, `git diff --check`; move to
`.todo/.done/`.
