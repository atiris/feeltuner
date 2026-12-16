# Own storage as backup and exchange

Owner, 2026-12-16: besides the relay, a person may connect their own cloud storage
(Google Drive, Dropbox, OneDrive, all three in the first phase): one private file is the
backup, and the exchange with a partner or family needs no server. UI benefit: no data
goes anywhere but the people's own storage. UI cost: no push; news arrives when the app
is opened. The relay stays; its backup and push fixes are the next phase. Plans: client
70-78, server `feeltuner-server/.todo/01-02`.

## Decision: an outbox per member, not one shared file (review by Fable, 2026-12-16)

The first draft had one shared file that every member read, merged and wrote. Rejected:
Drive v3 documents no conditional write, so concurrent writers lose records; any member
could delete others' records, forge `lastSeen` or swap a card; reading files another
account shares needs broader scopes. Chosen instead:

- Each person writes only `feeltuner-outbox.json` in their own app folder and shares it
  read-only by link. Peers only read it. No merge, no conflict, members may use
  different providers (a Drive user reads a Dropbox user's outbox).
- Outbox: `{ v, from (key id), records: [{ to (key id), blob }], seen: { [peerKeyId]:
  { seq, at } } }`. `id`, `at`, `kind` and a per-sender `seq` live inside the sealed
  payload (today's `sealFor` authenticates only version and key ids), so a record
  cannot be replayed, re-dated or reordered unnoticed. `seen` is the owner's ack: what
  they took from each peer and when they last looked ("Lucia looked 17 h ago").
- Pull: for each peer read their outbox, take records to me with `seq` above my cursor,
  store them locally (IndexedDB, the existing talk and snapshot stores), advance the
  cursor, then write my `seen`. The owner prunes records acked by the recipient or
  older than 30 days.
- Joining is pairing: the pairing card (QR, or a link with the card in the URL
  fragment) also carries the outbox link; the six-digit safety code stays mandatory.

## Provider facts (verify in plan 70's spike)

- Drive: `drive.appdata` + `drive.file` (non-sensitive, brand verification only); the
  token model has no refresh token, so sessions re-confirm about hourly with a tap.
- Dropbox: app folder + `sharing.write`; PKCE with an offline refresh token; development
  apps are capped at 500 users and need a production review after 50.
- OneDrive: `Files.ReadWrite` (least privilege for `/shares`); SPA refresh tokens die
  24 h after the interactive sign-in.
- Not verified: reading another account's link-shared file from the browser (Drive with
  an API key, Dropbox `get_shared_link_file`, OneDrive `/shares`) and CORS on each.

## Background

Pull on start, on focus and every minute while open. Periodic Background Sync exists
only for an installed Chromium app, gated by engagement, at best about every 12 h, and
needs a refresh token in the worker (realistically Dropbox only): a late, optional plan
(76) that the UI never promises.

## Backup

The encrypted backup goes automatically to the private file (debounced, at most hourly)
with a key derived once from the backup password and kept as a non-extractable
CryptoKey. Pairing identity keys become extractable and are wrapped with the backup key,
so a restore keeps partners (existing pairs pair again once).
