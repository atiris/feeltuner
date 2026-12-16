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
- No accounts. A device is its device key: an ECDSA P-256 key pair made on the device,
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
