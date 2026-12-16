# 70 - Own cloud storage providers (backup only)

Design: `.research/own-storage-exchange.md`. A person may connect Google Drive, Dropbox
or OneDrive to keep the encrypted backup there and restore from it. Owner, 2026-12-16:
these services are for backup and restore only, never an exchange between people (that is
the relay's job). This plan builds the provider layer only (no UI, no backup logic).

Parallel: yes
Touches: `src/storage/`, `src/data/db.ts`, `src/data/db.test.ts`, `.env.example`, `.research/own-storage-exchange.md`
Touch notes: new `src/storage/` (`provider.ts`, `google.ts`, `dropbox.ts`, `onedrive.ts`, `oauth.ts`, `fake.ts`, tests), `src/data/db.ts` (store `storage`), `.env.example`, `.research/own-storage-exchange.md`.

### Step 1 - Spike, interface, Google Drive [opus]
- [~] Spike against primary docs (and live, when the ids below exist in `.env.local`):
      for each provider the minimal app-folder scope, browser OAuth flow, token lifetime
      and CORS. Record findings with source URLs and date in the research file's
      "Provider facts".
- [x] `StorageProvider` interface: `id` (`google | dropbox | onedrive`), `connect()`
      (interactive, from a tap), `restore()` (silent, may answer `needs-tap`),
      `disconnect()` (revoke where offered, forget tokens), `account()` (display name or
      e-mail, shown only locally), `read(name)`, `write(name, bytes)` (private app folder,
      overwrite), `remove(name)`. Errors as `{ kind: 'auth' | 'quota' | 'offline' |
      'missing' | 'other' }`.
- [x] OAuth helper (`oauth.ts`): PKCE redirect flow in the same window with `state` check,
      return to the route the person left; tokens in IndexedDB store `storage` per device
      owner (not per profile), never in a backup or export.
- [x] Google: Identity Services token model, scope `drive.appdata` only, files in
      `appDataFolder`. No refresh token: `restore` answers `needs-tap` when expired.
- [x] Client ids from `VITE_GOOGLE_CLIENT_ID`, `VITE_DROPBOX_APP_KEY`,
      `VITE_ONEDRIVE_CLIENT_ID` (documented in `.env.example`); a provider without its id
      is not offered. `fake.ts`: an in-memory provider for unit and e2e tests (enabled by
      the existing e2e flag).
- [x] Check: `npm run check`, unit tests for the PKCE helper (verifier/challenge, state
      mismatch refused) and the fake provider.
- Progress (2026-12-16):
  - Spike from primary docs only (facts with URLs in the research file); live tries `[~]`:
    no `.env.local` with client ids exists. Open for later: CORS of Dropbox's token and
    revoke endpoints (undocumented), OneDrive app folder for work accounts.
  - Google runs the redirect token flow (`response_type=token`) in the same window, not the
    GIS popup script: the GIS token model wraps the same flow, and this way no Google
    script loads at runtime and all providers share one redirect path. The code model is
    out (it needs a client secret on a server). Revoke is a `no-cors` form post (the
    endpoint has no CORS). The account comes from Drive `about.get` (no extra scope).
  - Layout: `provider.ts` (interface, `StorageError` with `kind`, HTTP helpers),
    `oauth.ts` (PKCE, pending request in sessionStorage, `TokenSession` with renew hook),
    `index.ts` (offered providers, `finishRedirect()` for boot), `google.ts`, `fake.ts`.
    `connect(returnTo)` takes the hash route; `restore()` answers `ready | needs-tap |
    none` and throws `offline`. The redirect URI is the app's base URL.
  - No e2e flag existed: `VITE_STORAGE_FAKE=1` makes every provider the fake, kept in
    localStorage so a reload keeps it. Wiring it into `playwright.config.ts` and calling
    `finishRedirect()` from `src/main.ts` went to plan 71 (its Touches extended).
  - `.env*` is gitignored: `.env.example` is added with `git add -f`.
  - DB version 13, store `storage` keyed by provider; `db.test.ts` joined Touches for the
    store list.
  - Second view (critical: tokens, OAuth state): a review subagent runs at Finish over
    all three providers.

### Step 2 - Dropbox and OneDrive
- [x] Dropbox: PKCE with `token_access_type=offline`, app-folder permission with
      `files.content.read` / `files.content.write` only; refresh in the client.
- [x] OneDrive: PKCE against the Microsoft identity platform (`common` tenant), scope
      `Files.ReadWrite.AppFolder offline_access`, app root `/me/drive/special/approot`.
- [x] Check: `npm run check`, unit tests of the token refresh paths with a mocked `fetch`.
- Progress (2026-12-16): `refresh.test.ts` covers Dropbox renew/fresh/refused/offline,
  OneDrive rotation and ID-token account, Google expiry without a request. OneDrive adds
  `openid profile` to the scope so the ID token names the account (no Graph `User.Read`);
  its reads go through `@microsoft.graph.downloadUrl` (302 is not CORS-followable);
  disconnect only forgets (no SPA revoke). Dropbox passes no `scope` parameter: the app
  console's permissions apply (`account_info.read` is part of every scoped app). Dropbox
  revoke runs only with a still-fresh token.

## Finish
`npm run check`, `npm test`, `git diff --check`; skipped live checks (no client ids) are
`[~]` with a backlog line; move to `.todo/.done/`.

## Done - 2026-12-16
Shipped: `src/storage/` with the `StorageProvider` interface, a same-window OAuth helper
(PKCE, `state`, one renewal at a time), Google Drive (`drive.appdata`, redirect token flow),
Dropbox (app folder, offline refresh), OneDrive (app folder, rotating refresh), the fake
provider (`VITE_STORAGE_FAKE=1`), `finishRedirect()` for boot; DB store `storage` (v13);
`.env.example`; provider facts with sources. Second view (Sonnet review): no critical
finding; fixed single-flight renewal, Dropbox revoke after expiry, a foreign `state` no
longer spends the pending request, `returnTo` limited to hash routes, a bad ID token
no longer fails the sign-in, Drive quota only on `storageQuotaExceeded`.
Verified: `npm run check`, `npm test` (325 passed), `git diff --check`.
Left out: live tries against the real providers (no client ids) - backlog "Own storage
never tried live"; boot wiring and the e2e flag in `playwright.config.ts` - plan 71.
Skipped tests for plan 17: real-HTTP request shapes per provider (only refresh paths,
PKCE and the fake are unit-tested).
