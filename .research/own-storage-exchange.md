# Own storage as backup and exchange (draft for plans)

Owner, 2026-12-16: besides the relay, a person may connect their own cloud storage
(Google Drive, Dropbox, OneDrive - all three in the first phase). One private file is the
backup; a shared file is the exchange with a partner or family. Benefit to say in the UI:
no data goes anywhere but the people's own storage. Cost to say: no push; the app learns
news only when opened (or, installed on Android, when the browser wakes it).
The relay stays for partner and family; its backup and push fixes are the next phase.

## Concepts (UI names)

- **My storage**: one provider account per device owner, connected in Settings ->
  "Your data". Holds `feeltuner-backup` (the existing encrypted backup format).
- **Shared exchange**: a file on one person's storage, shared by them with chosen people
  (partner, family). Each member appends what they send and their `lastSeen`; everyone
  pulls only what is newer than their own last look, stores it locally (IndexedDB), and
  then works offline with it. Records older than 30 days are removed by whoever writes.

## Exchange file (JSON, one per group)

`{ v, group, members: { [memberId]: { card, lastSeen } }, records: [{ id, from, to,
kind: 'state'|'talk'|'help', at, blob }] }`
- `blob` is sealed per recipient with the existing pairing keys (ECDH + AES-GCM), exactly
  the relay payload; a family message is one record per recipient. Names never in the file.
- Pull: records with `to == me` and `at > cursor - 5 min` (clock skew), dedupe by id.
- Write: read with revision, merge (union by id, prune > 30 days, set own `lastSeen`),
  conditional write on the revision where the provider has one; else write, re-read,
  retry if own records are missing.
- The client implements `SyncAdapter` over it (`ExchangeAdapter`), so talk, help,
  snapshots and plan 61's boundary card work unchanged.

## Joining

The owner creates the group file, enters the member's account e-mail (provider share
API), and shows an invitation (QR or link) carrying the pairing card, provider and file
reference. The member connects the same provider and opens the file (Drive: Picker,
which grants `drive.file` access); both cards end in each other's pairing list.

## Provider scopes (to verify against primary docs in the first plan)

- Drive: `drive.appdata` (backup) + `drive.file` (exchange, Picker for files shared with me).
  Google's browser token model has no refresh token: no background sync.
- Dropbox: PKCE with refresh token; app-folder scope may not reach files shared by another
  account - verify, else full Dropbox scope.
- OneDrive: MSAL SPA (refresh token 24 h); `Files.ReadWrite.AppFolder` + shared items scope.
- Client ids from build env (`VITE_*_CLIENT_ID`); a provider without an id is hidden.

## Background

Open app: pull on start, on focus, every minute. Installed on Android (Chromium): Periodic
Background Sync, interval set by the browser (about daily at best); with a refresh token
the worker pulls and shows a local notification "news from Lucia". iOS and Drive: none.

## Backup

Automatic upload of the encrypted backup after changes (debounced, at most hourly) and on
demand; the key is derived once from the backup password and kept as a non-extractable
CryptoKey. The backup also carries the pairings (peer cards, own pairing keys wrapped with
the backup key), so a restore keeps partners and the exchange.

## Relay phase (next)

Server: zero-knowledge backup by login name (name + `authKey` hash; versions; own size
cap), a push event per message type (`answer`, `boundary`). Client: relay backup UI,
remote pairing via relay codes, push texts per event.
