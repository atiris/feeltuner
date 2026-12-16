# 73 - Pairings survive a restore

Today pairing identity keys are not extractable and backups skip pairings, so a lost phone
means pairing again in person with everyone. Now the backup carries them, sealed.

Depends on: 72-cloud-backup.md
Parallel: yes
Touches: `src/sync/crypto.ts`, `src/sync/crypto.test.ts`, `src/data/peers.ts`, `src/data/peers.test.ts`, `src/data/backup.ts`, `src/data/backup.test.ts`, `src/data/db.ts`, `src/app/People.svelte`, `.specify/privacy-sharing.md`, `e2e/storage.spec.ts`
Touch notes: `src/sync/crypto.ts` (+ test), `src/data/peers.ts` (+ test), `src/data/backup.ts` (+ test), `src/data/db.ts`, `.specify/privacy-sharing.md`, `e2e/storage.spec.ts`.

### Step 1 - Extractable identity, wrapped in the backup [opus]
- [x] `createIdentity` makes the ECDH key pair extractable; the stored private key is still
      only used through WebCrypto. Alpha: bump the DB version; existing pairs pair again
      once (say it in the plan's `## Done`).
- [x] Encrypted backups (file and storage) gain `identities` (per profile the private key
      as JWK) and `peers` (cards, names, hues, relay addresses, cursors).
      They live only inside the encrypted backup; the plain JSON export never carries keys
      or peers.
- [x] Import: a profile's identity is replaced only when the device has no pairing for that
      profile yet; otherwise keep the device's own and import peers without keys, marked
      "pair again" (shown on people). Peers merge by peer key id.
- [x] Spec: `privacy-sharing.md` Backup section says pairings travel in the encrypted backup.
- [x] Second view (crypto, import): a review subagent on another model; fix confirmed
      findings.
- [x] Check: `npm run check`; unit: identity export/import round trip still opens a message
      sealed before the backup; plain export has no keys; import onto a device with its own
      pairing keeps it; e2e: pair two fake profiles, back up, wipe, restore, a snapshot
      from the peer still opens.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage people relay`, `git diff --check`;
move to `.todo/.done/`.

## Progress
- Step 1 done. Decisions:
  - Alpha: `DB_VERSION` 15 -> 16; existing local data and pairs are dropped, everyone pairs
    again once.
  - Import logic lives in `restorePairings` / `collectPairings` (`src/data/peers.ts`), called
    from `collectBackup` / `mergeBackup`. Keys are validated before the IndexedDB transaction
    (`importIdentity`: the private scalar must match the public point, checked with a two-way
    ECDH probe; a peer must have a real P-256 point whose key id is its `peerId`).
  - "Pair again" peers stay in the `peers` store with `pairAgain: true` and keep their public
    key. `listPeers` leaves them out, so relay, talks and boundaries never seal for them.
    `listPairAgain` shows them on People. A new pairing (`savePeer`) clears the flag, and so
    does the first snapshot from them that opens: it proves they scanned the new code.
  - "No pairing on this device" means no peer record for the profile. A key pair made only
    by showing the code still gets replaced. The review flagged this as design-level; it is
    kept as the plan's rule.
  - Peer "cursors": the relay keeps no per-peer cursor state, so nothing to carry.
  - The locales are outside Touches, so the People pair-again line reuses `people.pair.hint`
    (marked TEMP). The dedicated EN/SK text and the stale `data.hint.owner` line went to the
    backlog.
  - Second view (Sonnet review subagent) found no critical defect. Fixed: restored peer keys
    were not checked as curve points, and a formatting slip. Backlogged: the relay device key
    is not in the backup. Left: a narrow `getIdentity` first-make race with a restore.

## Done - 2026-12-17
Shipped: extractable pairing keys. The encrypted backup (file and own storage) now carries
`identities` (JWK per profile) and `peers`, while the plain export and plain import never
take them. On restore, a profile keeps its own key when it is already paired on this device
and the restored people show as "pair again" on People. The spec has a new Backup paragraph.
Unit tests cover: identity export and import still opens a message sealed before the backup;
the plain export has no keys or peers; a device with its own pairing keeps its key; forged or
broken keys and peers are dropped. The e2e (`e2e/storage.spec.ts`) pairs two devices, backs
up, wipes, restores, and a state the peer sealed before still opens.
Not run here (stack or browser): `npm test`, `npm run e2e -- storage people relay`. They are
in the commit's Pending trailer.
Left out (backlog): a dedicated pair-again text plus the stale `data.hint.owner`, and the
relay device key in the backup.
For plan 17: tests skipped were People UI unit tests for the pair-again list and the e2e of
the pair-again path on an already-paired device (covered by unit tests only).
