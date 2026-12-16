# 70 - Own cloud storage providers (backup only)

Design: `.research/own-storage-exchange.md`. A person may connect Google Drive, Dropbox
or OneDrive to keep the encrypted backup there and restore from it. Owner, 2026-12-16:
these services are for backup and restore only, never an exchange between people (that is
the relay's job). This plan builds the provider layer only (no UI, no backup logic).

Parallel: yes
Touches: `src/storage/`, `src/data/db.ts`, `.env.example`, `.research/own-storage-exchange.md`
Touch notes: new `src/storage/` (`provider.ts`, `google.ts`, `dropbox.ts`, `onedrive.ts`, `oauth.ts`, `fake.ts`, tests), `src/data/db.ts` (store `storage`), `.env.example`, `.research/own-storage-exchange.md`.

### Step 1 - Spike, interface, Google Drive [opus]
- [ ] Spike against primary docs (and live, when the ids below exist in `.env.local`):
      for each provider the minimal app-folder scope, browser OAuth flow, token lifetime
      and CORS. Record findings with source URLs and date in the research file's
      "Provider facts".
- [ ] `StorageProvider` interface: `id` (`google | dropbox | onedrive`), `connect()`
      (interactive, from a tap), `restore()` (silent, may answer `needs-tap`),
      `disconnect()` (revoke where offered, forget tokens), `account()` (display name or
      e-mail, shown only locally), `read(name)`, `write(name, bytes)` (private app folder,
      overwrite), `remove(name)`. Errors as `{ kind: 'auth' | 'quota' | 'offline' |
      'missing' | 'other' }`.
- [ ] OAuth helper (`oauth.ts`): PKCE redirect flow in the same window with `state` check,
      return to the route the person left; tokens in IndexedDB store `storage` per device
      owner (not per profile), never in a backup or export.
- [ ] Google: Identity Services token model, scope `drive.appdata` only, files in
      `appDataFolder`. No refresh token: `restore` answers `needs-tap` when expired.
- [ ] Client ids from `VITE_GOOGLE_CLIENT_ID`, `VITE_DROPBOX_APP_KEY`,
      `VITE_ONEDRIVE_CLIENT_ID` (documented in `.env.example`); a provider without its id
      is not offered. `fake.ts`: an in-memory provider for unit and e2e tests (enabled by
      the existing e2e flag).
- [ ] Check: `npm run check`, unit tests for the PKCE helper (verifier/challenge, state
      mismatch refused) and the fake provider.

### Step 2 - Dropbox and OneDrive
- [ ] Dropbox: PKCE with `token_access_type=offline`, app-folder permission with
      `files.content.read` / `files.content.write` only; refresh in the client.
- [ ] OneDrive: PKCE against the Microsoft identity platform (`common` tenant), scope
      `Files.ReadWrite.AppFolder offline_access`, app root `/me/drive/special/approot`.
- [ ] Check: `npm run check`, unit tests of the token refresh paths with a mocked `fetch`.

## Finish
`npm run check`, `npm test`, `git diff --check`; skipped live checks (no client ids) are
`[~]` with a backlog line; move to `.todo/.done/`.
