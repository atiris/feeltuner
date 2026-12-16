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

## Provider facts (plan 70 spike, primary docs read 2026-12-16; not yet tried live)

- Drive: `drive.appdata` is non-sensitive (brand verification only), files go to
  `parents: ["appDataFolder"]` and are listed with `spaces=appDataFolder`
  ([appdata](https://developers.google.com/workspace/drive/api/guides/appdata),
  [scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)).
  `about.get` accepts `drive.appdata` and needs `fields`, so the account name needs no
  extra scope ([about.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/about/get)).
  Quota: 403 `storageQuotaExceeded`
  ([errors](https://developers.google.com/workspace/drive/api/guides/handle-errors)).
  A browser-only app has no refresh token (the code model needs a client secret on a
  server), so a session re-confirms about hourly (`expires_in` 3599 in practice) with a tap.
  The redirect token flow (`response_type=token`, `state`, `prompt=none`) is documented
  but labelled legacy; the GIS token model is a popup wrapper of it. The revoke endpoint
  has no CORS: post a form, the answer stays opaque
  ([implicit flow](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow)).
- Dropbox: PKCE without a secret (send `client_id` and `code_verifier`),
  `token_access_type=offline` gives a refresh token, refreshed with `client_id` only;
  short-lived access tokens (`expires_in` 14400); revoke `POST /2/auth/token/revoke`
  ([oauth](https://docs.dropboxapi.com/dropbox-api/docs/oauth),
  [revoke](https://docs.dropboxapi.com/dropbox-api/api-reference/user-endpoints/auth/token-revoke)).
  CORS of the token and revoke endpoints is not stated in the docs. Development apps link
  at most 500 users; after 50 linked users there are two weeks to apply for production,
  or linking freezes ([developer guide](https://docs.dropboxapi.com/dropbox-api/docs/developer-resources/developer-guide)).
- OneDrive: `Files.ReadWrite.AppFolder`, folder `/drive/special/approot`
  ([app folder](https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/special-folders-appfolder));
  token redemption from the browser needs the `spa` redirect type with PKCE; access token
  `expires_in` about 3600; SPA refresh tokens die 24 h after the interactive sign-in
  ([auth code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow),
  [refresh tokens](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens)).
  `GET .../content` answers 302, which a CORS request cannot follow: read through
  `@microsoft.graph.downloadUrl`; a simple `PUT .../content` takes up to 250 MB
  ([get content](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content),
  [put content](https://learn.microsoft.com/en-us/graph/api/driveitem-put-content)).
  No revoke endpoint for a SPA: disconnect forgets the tokens.

## Backup

The encrypted backup goes automatically to the private file (debounced, at most hourly)
with a key derived once from the backup password and kept as a non-extractable
CryptoKey. Pairing identity keys become extractable and are wrapped with the backup key,
so a restore keeps partners (existing pairs pair again once).
