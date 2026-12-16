# Relay server API

The HTTP contract between the FeelTuner client and `atiris/feeltuner-server`. The client
talks to it only through a `SyncAdapter` (`src/sync/adapter.ts`); a server adapter maps
each interface call to one endpoint below. Nothing else in the client knows the server.

The relay is opt-in. Off by default; the person enters a server URL in settings. Apart
from the one-time AI model download it is the only call the app makes at runtime.

## Principles

- The server stores and forwards end-to-end encrypted blobs only. It never sees feelings,
  notes, names, keys or the content of a help call. Snapshots are sealed on the device
  for one paired person (ECDH P-256 + AES-GCM, as for the QR and file flows).
- No accounts. A device is its device key: an ECDSA P-256 key pair made on the device.
  The public key (base64url, raw) is the device id.
- Paid scope is storage, sync and notifications. Free use of the app never depends on it.
- A blob lives until it is fetched and acknowledged, and at most 30 days.
- Sizes: a blob is at most 256 KiB (the same bound as a QR/file message).

## Authentication

Every request except `POST /v1/devices` carries:

- `X-Device: <device id>`
- `X-Time: <unix ms>` (the server refuses a skew over 5 minutes)
- `X-Signature: <base64url ECDSA signature>` over `METHOD "\n" PATH "\n" X-Time "\n" SHA-256(body) base64url`

Errors: `401` bad or stale signature, `402` subscription required, `404` unknown id,
`413` blob too large, `429` rate limit (with `Retry-After`). Bodies are JSON
`{ "error": "<code>" }`.

## Endpoints

### Device

`POST /v1/devices` - register a device. Body `{ "publicKey": "<base64url>" }`, answers
`201 { "device": "<id>" }`. Idempotent for the same key. `DELETE /v1/devices/self`
removes the device, its blobs and its subscriptions.

### Pairing relay

Replaces carrying a pairing card by hand; the card itself is still the client's sealed
`P` message.

- `POST /v1/pairing` body `{ "blob": "<base64url>" }` answers `201 { "code": "<8 chars>" }`;
  the code is valid for 10 minutes and one read.
- `GET /v1/pairing/{code}` answers `200 { "blob": "<base64url>" }` and deletes it.

### Snapshots

- `PUT /v1/snapshots/{recipient}` body `{ "blob": "<base64url>" }` - the latest sealed
  snapshot for one paired device; it replaces the previous one from this sender.
  `204`.
- `GET /v1/snapshots` answers `200 { "items": [{ "id", "from", "blob", "sentAt" }] }`.
  `DELETE /v1/snapshots/{id}` acknowledges one (`204`).

### Push subscriptions and notifications

- `PUT /v1/push` body is a Web Push subscription `{ "endpoint", "keys": { "p256dh", "auth" } }`.
  `DELETE /v1/push` removes it.
- `POST /v1/notify/{recipient}` body `{ "event": "state" | "talk" }` - the server sends a
  Web Push whose payload carries only the event kind and the sender's device id; the
  client resolves the name locally. `202`.

### Help calls

`POST /v1/help/{recipient}` body `{ "blob": "<base64url>" }` - a sealed "I need you now"
message, delivered as a high-urgency Web Push and kept like a snapshot until fetched.
`202`. It appears in `GET /v1/snapshots` with `"kind": "help"`.

### Subscription status

`GET /v1/subscription` answers `200 { "active": boolean, "until": <unix ms> | null,
"features": ["storage", "sync", "notifications"] }`. The adapter's `status()` reports
`online`, `canNotify` and `canCallForHelp` from this; payment itself happens outside the
client.

## Adapter mapping

| `SyncAdapter` | Call |
| --- | --- |
| `pair` | `POST /v1/pairing`, then `GET /v1/pairing/{code}` on the other device |
| `pushSnapshot` | `PUT /v1/snapshots/{recipient}` |
| `pullSnapshots` | `GET /v1/snapshots`, then `DELETE` each taken |
| `notify` | `POST /v1/notify/{recipient}` |
| `callForHelp` | `POST /v1/help/{recipient}` |
| `status` | `GET /v1/subscription` |
