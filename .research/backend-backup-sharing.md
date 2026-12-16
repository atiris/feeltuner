# Backend: backup, sharing and alternatives without an own server

Analysis 2026-12-16 of the relay (`atiris/feeltuner-server`, contract `docs/server-api.md`)
against the queued plans 53-69 and the owner's goals: an encrypted backup the server
cannot read (known only by a login name), linking partners and family, notifications.

## What the relay does today

- No accounts: a device key is the identity; one device per profile.
- Sealed blobs between paired devices: `state` (latest snapshot replaces the previous one),
  `talk`, `help`; inbox of 200 items, 30 days, 256 KiB per blob.
- Web Push with `{ event, from }` only; `help` with high urgency.
- One-shot pairing codes (10 minutes) - the client does not use them, pairing is QR/file.
- Subscription endpoint is a stub.

## Plans 53-69 against the relay

Enough. No plan adds an endpoint: new private data (people, partner, diary, parked
thoughts, compass, reco log) is local and "in backup as stored"; the one new message,
plan 61's boundary card, rides the existing sealed `talk` transport.

## Gaps against the owner's goals

| Goal | Today | Gap |
| --- | --- | --- |
| Encrypted backup on the server, unlockable by name + password | Backup is only a password-encrypted file the person keeps (PBKDF2 + AES-GCM) | No storage endpoint, no login name, 256 KiB cap is far too small for years of entries |
| Restore on a new phone | Pairing keys are not extractable and not in the backup | After a lost phone every partner and family member pairs again in person; their sends go to a dead device id |
| Pair at a distance | Relay pairing codes exist | Client never uses them (QR or file only) |
| Family | Pairwise pairing, snapshot sent to each peer | Works for a small family; no group, each new member pairs with everyone |
| Notification wording | Push carries only `talk` / `help` / `state` | A talk answer, a help answer ("on my way") and a boundary card all notify "X wants to talk" |
| Own devices (phone + tablet) | Each device is a separate identity | No sync between own devices (spec: later, paid) |
| Payment | Stub | Not started (spec: storage, sync, notifications are the paid scope) |

## Backup with a login name the server knows (proposal)

Zero-knowledge pattern used by password managers:

- On the device: `master = KDF(password, salt from name)`; `encKey = HKDF(master, "enc")`
  seals the backup, `authKey = HKDF(master, "auth")` logs in. The server stores the name,
  a slow hash of `authKey` and the sealed backup; it never sees the password or `encKey`.
- Versions: keep the last few, so a corrupted or hostile upload does not overwrite the only copy.
- Size: its own cap (tens of MiB), not the 256 KiB blob cap.
- Login attempts rate-limited per name; a forgotten password loses the backup, as the
  PIN does today.
- Weakness: the operator holds the sealed backup and can guess offline, so the password
  minimum and KDF cost matter (Argon2id preferred over PBKDF2 where available).
- The backup should carry the pairings (peer public keys, relay ids) and a sealed copy
  of the profile's own keys, so a restore keeps the partners.

## Without an own server

| Option | Backup | Partner sharing | Notifications | Notes |
| --- | --- | --- | --- | --- |
| Share sheet / save file to Drive, iCloud Files (exists) | Manual, works everywhere | Manual (file) | None | Zero infrastructure |
| Google Drive API from the browser (`drive.appdata` / `drive.file`, OAuth in the client) | Automatic, private app folder | Possible: A creates a file, shares it with B's e-mail, B opens it once via the Google Picker; both poll | None: Drive change notifications need an own HTTPS webhook | Needs a Google account on both sides; Google sees who shares with whom and when, never the content; non-sensitive scopes need no security assessment |
| Dropbox / OneDrive (PKCE in the browser) | As Drive | Harder | None | Same pattern, other accounts |
| iCloud (CloudKit JS) | Possible | Possible | None | Needs a paid Apple developer account |
| Public relays (e.g. Nostr), WebRTC P2P | Not a backup | Possible with E2E | None / both online | Third-party infrastructure or both devices online at once |
| Serverless host (Cloudflare Workers + D1/R2, Firebase) | Yes | Yes | Yes (Web Push sent from the function) | Still a backend, only without a VM to run |

Web Push needs a sender that holds the VAPID private key and calls the push service; a
browser cannot reliably do that for another person's device (the key would have to sit in
every client and push services are not meant for browser-origin calls). So a help call
that wakes a partner always needs some server-side code.

## Recommendation

1. Keep the relay for partner and family: it is small, done, end-to-end and the only way
   to a real push ("I need you now").
2. Backup: add the zero-knowledge backup storage (name + password) to the relay, with
   pairings in the backup. A no-server alternative for people without the relay: Google
   Drive `appdata` as an automatic target of the existing encrypted backup file.
3. If running a VM is the concern, the relay fits a serverless host; that is a hosting
   choice, not a product change.
4. Before plan 61 lands: a push needs its own event for answers and boundaries, or the
   partner reads "wants to talk" for "on my way".
