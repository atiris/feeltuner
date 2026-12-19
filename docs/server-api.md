# Relay server API

The HTTP contract between the FeelTuner client and `atiris/feeltuner-server`. The client
talks to it only through a `SyncAdapter` (`src/sync/adapter.ts`); a server adapter maps
each interface call to one endpoint below. Nothing else in the client knows the server.

The relay is opt-in. Off by default; the person enters a server URL in settings. Apart
from the one-time AI model download it is the only call the app makes at runtime.

## Principles

- The server stores and forwards end-to-end encrypted blobs only. It never sees feelings,
  notes, names, keys or the content of a talk request or help call. Blobs are sealed on
  the device for one paired person (ECDH P-256 + AES-GCM, as for the QR and file flows).
- No accounts for sharing (backup accounts below hold only a sealed backup). A device is its device key: an ECDSA P-256 key pair made on the device,
  separate from the profile's ECDH key. The public key (base64url of the 65-byte raw
  point) is the device id. Paired devices learn each other's device id from the pairing
  card.
- Paid scope is storage, sync and notifications. Free use of the app never depends on it.
- A blob lives until it is fetched and acknowledged, and at most 30 days. A device idle for 90 days is forgotten (the app registers it again).
- Sizes: a blob is at most 256 KiB decoded (the same bound as a QR/file message).
- The server logs no request content and no device ids.

## Authentication

Every request except `POST /v1/devices`, `GET /v1/push/key` and `GET /healthz` carries:

- `X-Device: <device id>` of a registered device
- `X-Time: <unix ms>` (the server refuses a skew over 5 minutes)
- `X-Signature: <base64url ECDSA P-256 / SHA-256 signature>` in IEEE P1363 form (`r || s`,
  64 bytes, what WebCrypto `sign` returns) over
  `METHOD "\n" PATH "\n" X-Time "\n" base64url(SHA-256(body))`; PATH has no query and
  an empty body hashes as zero bytes

A signature is accepted once: the same signature again (or its `(r, n - s)` twin) within
the 5 minute window is a replay and gets `401`.

Errors: `400` malformed request, `401` bad, stale or replayed signature or unknown device,
`402` subscription required (not used yet), `404` unknown id or route, `413` blob too
large, `429` rate limit (with `Retry-After` seconds). Bodies are JSON `{ "error": "<code>" }`.

Rate limits: 120 signed requests a minute per device; 20 registrations a minute per
client address; 10 pairing codes created and 10 looked up a minute per device. A
recipient holds at most 200 waiting items (about 24 MiB); beyond that a send gets `429`
`inbox_full` until the recipient acknowledges some.

CORS: `https://feeltuner.com`, `http://localhost:*` and `http://127.0.0.1:*`; a server
operator may add origins.

## Endpoints

### Device

`POST /v1/devices` - register a device. Body `{ "publicKey": "<base64url>" }`, answers
`201 { "device": "<id>" }`. Idempotent for the same key. `DELETE /v1/devices/self`
removes the device, every blob it sent or should receive, and its push subscription
(`204`).

### Pairing relay

Replaces carrying a pairing card by hand; the card itself is still the client's sealed
`P` message.

- `POST /v1/pairing` body `{ "blob": "<base64url>" }` answers `201 { "code": "<8 chars>" }`;
  the code (uppercase letters and digits without look-alikes, read case-insensitively)
  is valid for 10 minutes and one read.
- `GET /v1/pairing/{code}` answers `200 { "blob": "<base64url>" }` and deletes it.

### Inbox: snapshots, talk messages and help calls

- `PUT /v1/snapshots/{recipient}` body `{ "blob": "<base64url>" }` - the latest sealed
  snapshot for one paired device; it replaces the previous one from this sender. `204`.
- `POST /v1/talk/{recipient}` body `{ "blob": "<base64url>", "push"?: "talk" | "answer" | "boundary" | "none" }` - a
  sealed talk request, answer or boundary card; kept beside earlier ones and announced with
  the push the sender names (`talk` by default; `none` stores without a push; anything else
  `400 bad_event`). The stored kind stays `talk`. `202`.
- `POST /v1/help/{recipient}` body `{ "blob": "<base64url>" }` - a sealed "I need you now"
  message, kept beside earlier ones and announced with a high-urgency `help` push. `202`.
- `GET /v1/snapshots` answers `200 { "items": [{ "id", "kind", "from", "blob", "sentAt" }] }`,
  oldest first, `kind` one of `"state" | "talk" | "help"`.
- `DELETE /v1/snapshots/{id}` acknowledges one addressed to the caller (`204`); the
  server deletes it.

The recipient must be a registered device, else `404`.

### Push subscriptions and notifications

- `GET /v1/push/key` answers `200 { "publicKey": "<base64url VAPID key>" }`, the
  `applicationServerKey` for `PushManager.subscribe`.
- `PUT /v1/push` body is a Web Push subscription `{ "endpoint", "keys": { "p256dh", "auth" } }`
  whose endpoint is on a known push service (FCM, Mozilla, Windows, Apple) on port 443,
  else `400`; it replaces the device's earlier one. `204`.
  `DELETE /v1/push` removes it (`204`).
- `POST /v1/notify/{recipient}` body `{ "event": "state" | "talk" | "answer" | "boundary" }` - the server sends a
  Web Push. `202`, also when the recipient has no subscription.

Every push payload is JSON `{ "event": "state" | "talk" | "answer" | "boundary" | "help", "from": "<sender device id>" }`,
encrypted for the subscription per the Push API (RFC 8291); the client resolves the
name locally. A subscription the push service reports gone (`404`/`410`) is deleted.

### Subscription status

`GET /v1/subscription` answers `200 { "active": boolean, "until": <unix ms> | null,
"features": ["storage", "sync", "notifications"] }`. For now a stub: always active with
every feature. The adapter's `status()` reports `online`, `canNotify` and
`canCallForHelp` from this; payment itself happens outside the client.

### Health

`GET /healthz` answers `200 { "ok": true }`.

## Backup accounts

An account exists only to hold one person's encrypted backup under a login name. The
server knows the name, the KDF salt and rounds, a slow hash of the auth key and sealed
bytes; never the password, the encryption key or any content. Client: `src/sync/relay-backup.ts`.

Keys, on the device:

- `master = PBKDF2-SHA256(password, kdfSalt, rounds)`, 32 bytes; `kdfSalt` is 16 random
  bytes made at registration, `rounds` is 600 000 (what the server answers for an unknown
  name, so the rounds do not tell that a name exists). At login the client accepts
  100 000 - 2 000 000 rounds.
- `authKey = HKDF-SHA256(master, salt = empty, info = "feeltuner auth")`, 32 bytes,
  base64url; the only key sent. The server stores `scrypt(authKey, rowSalt)`.
- `encKey = HKDF-SHA256(master, salt = empty, info = "feeltuner enc")`, an AES-GCM-256 key
  that seals the backup in the encrypted export format (`feeltuner-backup`, whose `salt`
  and `rounds` then name the account's KDF; the file opens only with `encKey`).
- The client keeps `master` and `encKey` as non-extractable CryptoKeys, so later uploads
  need no password, and fetches a session token when needed.

Endpoints, unsigned (no device key), JSON, errors as above (`{ "error": "<code>" }`):

- `GET /v1/accounts/{name}/salt` answers `{ "kdfSalt", "kdf": { "name": "PBKDF2-SHA256", "rounds" } }`;
  an unknown name gets a stable made-up salt and 600 000 rounds.
- `GET /v1/registration` -> `{ mode }`, `closed`, `approval` or `open`.
- `GET /v1/plans` -> `{ plans: [{ code, months, priceCents, currency, recurring, trialMonths }] }`,
  the switched-on plans, public, so the app shows the price before anyone registers. Without
  an answer the app shows monthly 1.50 EUR (`src/sync/plans.ts`).
- `POST /v1/accounts` `{ name, kdfSalt, rounds, authKey }` -> `201`; `202 { status: "pending" }`
  in `approval` mode (the account waits for the owner); `403 registration_closed` in `closed`;
  `409 name_taken`. Names are lowercase `[a-z0-9._-]{1,32}` (the server lowercases first).
- `POST /v1/sessions` `{ name, authKey }` -> `200 { token, expiresAt }`, a 30 minute
  token; `401 bad_login`; `403 account_pending` for the right key of a waiting account.
- The account portal and payments live on `account.feeltuner.com`, outside the client; payment
  covers server storage, sync and notifications only. The welcome opens it as
  `https://account.feeltuner.com/?return=<app address>`; the portal sends the person back to
  `<app address>?registered=<login name>` once the account exists, else
  `<app address>?registration=cancelled`; the query goes before the address's `#/...` place, and
  only the app's own origin (or localhost) is followed. "Account and security" sends
  `<app address>#/me`, so the person lands back there. The app then signs in with the name and the
  password chosen there (`POST /v1/sessions` as above, never registering).
- With `Authorization: Bearer <token>` (`401 bad_token` when stale):
  - `PUT /v1/backup`, raw body (`application/octet-stream`, at most 32 MiB) ->
    `201 { version, size, at }`; the last 5 versions are kept.
  - `GET /v1/backup` the latest bytes (`404` none); `GET /v1/backup/versions` ->
    `{ items: [{ version, size, at }] }`, newest first; `GET /v1/backup/{version}`.
  - `PUT /v1/accounts/self` `{ kdfSalt, rounds, authKey }` changes the password; the
    calling session stays (others end) and the client uploads a backup sealed with the
    new `encKey` right after.
  - `DELETE /v1/accounts/self` removes the account, its sessions and every version (`204`).

Limits: 10 failed logins an hour per name and 30 per client address, 5 registrations an
hour per address, 20 uploads an hour per account, then `429` with `Retry-After`. An account
without a login or upload for 400 days is deleted.

Client behaviour: turning the backup on registers the name; a taken name that opens with
the password is logged into and its latest backup merged in first. Uploads follow the
own-storage backup's rules (two quiet minutes, at most hourly, "Back up now"). Turning the
relay off stops the backup on the device and forgets its keys; the account stays.

## Pairing card

Pairing stays a QR code or file. With the relay on, the card also carries the sender's
device id (`dev`) and the server URL (`relay`, https, or http on localhost); a peer
without them is reached the local way. A profile has its own device (and so its own
inbox), and the client sends a `state` notify after each snapshot. The relay pairing
codes above are not used by the client.

## Adapter mapping

| `SyncAdapter` | Call |
| --- | --- |
| `pair` | `POST /v1/pairing`, then `GET /v1/pairing/{code}` on the other device |
| `pushSnapshot` | `PUT /v1/snapshots/{recipient}` |
| `pullSnapshots` | `GET /v1/snapshots`, then `DELETE` each taken |
| `notify` | `POST /v1/notify/{recipient}` |
| `callForHelp` | `POST /v1/help/{recipient}` |
| talk request / answer | `POST /v1/talk/{recipient}` |
| `status` | `GET /v1/subscription` |
