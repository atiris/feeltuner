# Own storage for backup

Owner, 2026-12-16: Google Drive, Dropbox and OneDrive (all three in the first phase) are
for backup and restore only. They are never used as a "server": no exchange between
people. Our relay (`feeltuner-server`), installed on the owner's own server, provides
everything else: partner and family sharing, sync, notifications, and its own backup by
login name. Plans: client 70-73, 77-78; server `feeltuner-server/.todo/01-02`.

## Rejected: own storage as a serverless exchange

Drafted first (one shared file, then an outbox per member after a Fable review) and
dropped by the owner, together with plans 74-76 (in `.todo/.done/`). Facts found on the
way, kept for reference: Drive v3 documents no conditional write; reading another
account's file needs broader scopes; no push without a server; Periodic Background Sync
is Chromium-only, about every 12 h at best.

## Provider facts (verify in plan 70's spike)

- Drive: `drive.appdata` (non-sensitive, brand verification only); the token model has
  no refresh token, so sessions re-confirm about hourly with a tap.
- Dropbox: app folder; PKCE with an offline refresh token; development apps are capped
  at 500 users and need a production review after 50.
- OneDrive: `Files.ReadWrite.AppFolder`; SPA refresh tokens die 24 h after the
  interactive sign-in.

## Backup

The encrypted backup goes automatically to the private file (debounced, at most hourly)
with a key derived once from the backup password and kept as a non-extractable
CryptoKey. Pairing identity keys become extractable and are wrapped with the backup key,
so a restore keeps partners (existing pairs pair again once).
