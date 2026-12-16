# 73 - Pairings survive a restore

Today pairing identity keys are not extractable and backups skip pairings, so a lost phone
means pairing again in person with everyone. Now the backup carries them, sealed.

Depends on: 72-cloud-backup.md
Parallel: yes
Touches: `src/sync/crypto.ts`, `src/sync/crypto.test.ts`, `src/data/peers.ts`, `src/data/peers.test.ts`, `src/data/backup.ts`, `src/data/backup.test.ts`, `src/data/db.ts`, `src/app/People.svelte`, `.specify/privacy-sharing.md`, `e2e/storage.spec.ts`
Touch notes: `src/sync/crypto.ts` (+ test), `src/data/peers.ts` (+ test), `src/data/backup.ts` (+ test), `src/data/db.ts`, `.specify/privacy-sharing.md`, `e2e/storage.spec.ts`.

### Step 1 - Extractable identity, wrapped in the backup [opus]
- [ ] `createIdentity` makes the ECDH key pair extractable; the stored private key is still
      only used through WebCrypto. Alpha: bump the DB version; existing pairs pair again
      once (say it in the plan's `## Done`).
- [ ] Encrypted backups (file and storage) gain `identities` (per profile the private key
      as JWK) and `peers` (cards, names, hues, relay addresses, cursors).
      They live only inside the encrypted backup; the plain JSON export never carries keys
      or peers.
- [ ] Import: a profile's identity is replaced only when the device has no pairing for that
      profile yet; otherwise keep the device's own and import peers without keys, marked
      "pair again" (shown on people). Peers merge by peer key id.
- [ ] Spec: `privacy-sharing.md` Backup section says pairings travel in the encrypted backup.
- [ ] Second view (crypto, import): a review subagent on another model; fix confirmed
      findings.
- [ ] Check: `npm run check`; unit: identity export/import round trip still opens a message
      sealed before the backup; plain export has no keys; import onto a device with its own
      pairing keeps it; e2e: pair two fake profiles, back up, wipe, restore, a snapshot
      from the peer still opens.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage people relay`, `git diff --check`;
move to `.todo/.done/`.
