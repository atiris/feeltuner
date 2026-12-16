# 77 - Backup on the relay by login name

Relay phase. The relay keeps an encrypted backup under a login name; it never learns the
password or the content. Server side: `feeltuner-server/.todo/01-account-backup.md`.

Depends on: 72-cloud-backup.md
Parallel: yes
Touches: `docs/server-api.md`, `src/sync/relay-backup.ts`, `src/sync/relay-backup.test.ts`, `src/data/backup.ts`, `src/data/db.ts`, `src/app/RelaySettings.svelte`, `src/app/DataSettings.svelte`, `src/app/FirstRun.svelte`, `e2e/relay.spec.ts`
Touch notes: `docs/server-api.md`, new `src/sync/relay-backup.ts` (+ test), `src/app/RelaySettings.svelte`, `src/app/FirstRun.svelte`, `src/data/backup.ts`, locales, `e2e/relay.spec.ts`.

### Step 1 - Contract, account, upload and restore [opus]
- [ ] Before starting: `../feeltuner-server/.todo/.done/01-account-backup.md` exists, else
      write `## Blocked - server plan 01 not done`. Copy its endpoint list into
      `docs/server-api.md` ("Backup accounts").
- [ ] Keys: `master = PBKDF2-SHA256(password, kdfSalt, rounds = BACKUP_ROUNDS)`;
      `authKey = HKDF(master, "feeltuner auth")`, `encKey = HKDF(master, "feeltuner enc")`,
      32 bytes each; only `authKey` is sent. `encKey` seals today's backup format.
- [ ] Relay settings: "Back up to the relay": choose a login name and password (the line
      "a forgotten password cannot be recovered"), register, then the same automatic
      upload as plan 72 (debounced, hourly cap, "Back up now", last backup time).
      The derived keys are kept as non-extractable CryptoKeys; the session token is
      fetched when needed.
- [ ] Restore on first run and in "Your data": relay URL, name, password -> latest version
      (or a chosen one from the version list), import by merge.
- [ ] Password change and "Delete my relay backup" in the same section.
- [ ] Second view (crypto): a review subagent on another model; fix confirmed findings.
- [ ] Check: `npm run check`; unit: key derivation vectors, wrong password; e2e against the
      local relay (as `e2e/relay.spec.ts` starts it): register, back up, wipe, restore.

## Finish
`npm run check`, `npm test`, `npm run e2e -- relay`, `git diff --check`; move to
`.todo/.done/`.
