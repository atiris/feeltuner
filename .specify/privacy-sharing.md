# Profiles, privacy and sharing

## Profiles on one device

- Profile kinds: `owner` (the main adult), `adult`, `child` (kid mode forced),
  `guest` (ephemeral).
- Optional PIN per profile; the owner profile PIN also locks the intimate diary.
- A child profile can be logged into quickly from the owner profile ("log for
  Ema") without leaving the owner's session.
- Guest mode: started from the owner profile, locked by the owner PIN; the guest sees a
  fresh demo profile with fictional sample data, can try everything, and cannot reach
  other profiles, export or settings beyond language. Leaving requires the PIN and wipes
  the guest data.

## Share levels

Per entry, with a per-profile default: `private` (default), `district` (only the city
district and its changes), `feeling` (feelings + intensity, no note), `full` (also the
note, and an optional "let's talk about this" flag). Intimate diary entries are
always private unless shared explicitly to one partner, and never appear in stats,
the city, child views or exports without a separate confirmation.

## Partner and family exchange without a server

- Pairing: two devices exchange public keys (ECDH P-256 via WebCrypto) by scanning
  each other's QR code. Each later snapshot is encrypted (AES-GCM) for the paired
  person.
- A snapshot holds only what the share levels allow: current district, recent shared
  feelings, "what helps me now", talk requests. It travels as a QR code (compressed,
  split into several codes when needed) or as a file through the Web Share API.
- The receiving device shows the person's state and "what can we do from our
  position" advice.

## Backup and device transfer

Full export and import as a password-encrypted file (PBKDF2 + AES-GCM); a plain JSON
export for the person's own use. Importing merges by entry id.

## Relay server (opt-in)

A minimal relay in the private server repository: paired devices post and fetch
end-to-end encrypted blobs (snapshots, talk requests, help calls) addressed by
device key, and receive Web Push notifications ("Lucia wants to talk", "new state
from Peter") whose payload carries no readable content. Off by default; enabled in
settings with a server URL, after which it is the only runtime call besides the AI
model download. No accounts and no payment yet; blobs expire after delivery or 30
days. The relay never sees plain content, names or keys.

## Backend seam

`src/sync/` defines a `SyncAdapter` interface (push snapshot, pull snapshots, pair,
notify, call for help). Phase one ships `LocalAdapter` (QR / file) only. The private
server implements the HTTP contract in `docs/server-api.md`; the server sees only
end-to-end encrypted blobs. Payment covers only server storage, sync and notifications.
