# 74 - Exchange through outboxes in own storage

Design: `.research/own-storage-exchange.md` (Decision: an outbox per member). Each person
writes only their own outbox; paired people read it by link. Snapshots, talk requests,
help calls and boundary cards travel there exactly as over the relay.

Depends on: 73-pairings-in-backup.md
Touches: new `src/domain/outbox.ts` (+ test), new `src/sync/exchange.ts` (+ test),
`src/sync/crypto.ts` (sealed metadata), `src/sync/adapter.ts`, `src/sync/relay.ts`
(shared seal), `src/data/peers.ts`, `src/data/talks.ts`, `src/data/db.ts`, the sync
trigger in the app shell.

### Step 1 - Outbox format and the adapter [opus]
- [ ] Sealed payload `{ id, kind: 'state'|'talk'|'help', at, seq, body }`: `seq` grows per
      sender and recipient; `id`, `at`, `kind`, `seq` are inside the AES-GCM envelope.
      The relay path uses the same payload, so both transports share one opener. A record
      with `seq` at or below the cursor is ignored (replay).
- [ ] File `feeltuner-outbox.json` in the own app folder (Drive: the `FeelTuner` folder),
      `{ v: 1, from: <key id>, records: [{ to: <key id>, blob }], seen: { [peerKeyId]:
      { seq, at } } }`, link-shared read-only once (`shareLink`), the link stored on the
      profile. Per profile one outbox (a profile is a pairing identity).
- [ ] `ExchangeAdapter` implements `SyncAdapter`: send = append a sealed record per
      recipient and write the own outbox (one write per sync round, batched); pull = for
      each peer with an outbox link `readLink`, take records to me with `seq` > cursor,
      store them through the existing snapshot and talk stores, advance the cursor, then
      set `seen[peer] = { seq, at: now }` in the own outbox. A snapshot keeps only the
      latest per recipient (older `state` records dropped on write).
- [ ] Prune on every write: records the recipient's `seen` covers, and records older than
      30 days. Outbox over 2 MiB drops the oldest `state` records first.
- [ ] A peer is reached by relay, outbox or both (card fields); sending prefers the relay
      when both work, else the outbox.
- [ ] Sync rounds: on start, on coming to the front, every minute while open (the relay's
      existing loop); errors are per peer and quiet.
- [ ] Second view (crypto): a review subagent on another model; fix confirmed findings.
- [ ] Check: `npm run check`; unit: payload round trip, replay and reorder refused, prune by
      `seen` and age, size cap; two fake accounts exchange a snapshot, a talk request and a
      help call in both directions; different fake providers per side.

## Finish
`npm run check`, `npm test`, `npm run e2e -- relay people`, `git diff --check`; move to
`.todo/.done/`.

## Dropped - 2026-12-16
Owner: own cloud storage (Drive, Dropbox, OneDrive) is for backup and restore only, never an exchange; partner and family sharing, sync and notifications stay on the relay.
