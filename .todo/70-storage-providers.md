# 70 - Own cloud storage providers

Design: `.research/own-storage-exchange.md`. A person may connect Google Drive, Dropbox
or OneDrive; the app keeps its private backup there and an outbox that paired people read
by link. This plan builds the provider layer only (no UI, no backup, no exchange).

Depends on: 69-desired-state.md
Touches: new `src/storage/` (`provider.ts`, `google.ts`, `dropbox.ts`, `onedrive.ts`,
`oauth.ts`, `fake.ts`, tests), `src/data/db.ts` (store `storage`), `.env.example`,
`.research/own-storage-exchange.md`.

### Step 1 - Spike, interface, Google Drive [opus]
- [ ] Spike against primary docs (and live, when the ids below exist in `.env.local`):
      for each provider the minimal scopes, browser OAuth flow, token lifetime, and
      whether a browser can read a file another account shared by link (Drive: `files.get`
      `alt=media` with an API key; Dropbox: `sharing/get_shared_link_file`; OneDrive:
      `/shares/{encoded}`) including CORS. Record findings with source URLs and date in
      the research file's "Provider facts". A provider that cannot be read cross-account
      from a browser is written up there and its plan 74 path says so.
- [ ] `StorageProvider` interface: `id` (`google | dropbox | onedrive`), `connect()`
      (interactive, from a tap), `restore()` (silent, may answer `needs-tap`),
      `disconnect()` (revoke where offered, forget tokens), `account()` (display name or
      e-mail, shown only locally), `readOwn(name)`, `writeOwn(name, bytes)` (app folder,
      overwrite), `shareLink(name)` (read-only link, made once), `readLink(link)`
      (another account's file, works without the reader's own login where the provider
      allows). Errors as `{ kind: 'auth' | 'quota' | 'offline' | 'missing' | 'other' }`.
- [ ] OAuth helper (`oauth.ts`): PKCE redirect flow in the same window with `state` check,
      return to the route the person left; tokens in IndexedDB store `storage` per device
      owner (not per profile), never in a backup or export.
- [ ] Google: Identity Services token model, scopes `drive.appdata` + `drive.file`; files in
      `appDataFolder` cannot be link-shared, so the outbox lives in a `FeelTuner` folder the
      app creates (`drive.file`), the backup in `appDataFolder`. No refresh token: `restore`
      answers `needs-tap` when the token expired.
- [ ] Client ids from `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`, `VITE_DROPBOX_APP_KEY`,
      `VITE_ONEDRIVE_CLIENT_ID` (documented in `.env.example`); a provider without its id
      is not offered. `fake.ts`: an in-memory provider for unit and e2e tests (enabled by
      the existing e2e flag), links readable across two fake accounts.
- [ ] Check: `npm run check`, unit tests for the PKCE helper (verifier/challenge, state
      mismatch refused) and the fake provider.

### Step 2 - Dropbox and OneDrive
- [ ] Dropbox: PKCE with `token_access_type=offline`, app-folder permission + `sharing.write`
      / `sharing.read`; refresh in the client; `shareLink` via `create_shared_link_with_settings`
      (viewer), `readLink` via `get_shared_link_file`.
- [ ] OneDrive: MSAL-free PKCE against the Microsoft identity platform (`common` tenant),
      scope `Files.ReadWrite offline_access`, app root `/me/drive/special/approot`;
      `shareLink` via `createLink` (`view`, anonymous where the account allows, else
      `organization` fails with `kind: 'other'` and a clear message key), `readLink` via
      `/shares/u!{base64url}/driveItem/content`.
- [ ] Check: `npm run check`, unit tests of the link encoders and token refresh paths with
      a mocked `fetch`.

## Finish
`npm run check`, `npm test`, `git diff --check`; skipped live checks (no client ids) are
`[~]` with a backlog line; move to `.todo/.done/`.
