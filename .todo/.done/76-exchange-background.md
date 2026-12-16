# 76 - Background pull for an installed app (best effort)

Design: `.research/own-storage-exchange.md` (Background). Periodic Background Sync
exists only for an installed Chromium app, gated by engagement, at best about every 12 h,
and needs a usable token in the service worker (Dropbox refresh token; OneDrive only
within 24 h of a sign-in; Google never). The UI never promises it.

Depends on: 75-exchange-ui.md
Touches: `src/sw.ts`, `src/sync/exchange.ts`, `src/storage/dropbox.ts`,
`src/storage/onedrive.ts`, `src/app/StorageSettings.svelte`, locales.

### Step 1 - Periodic pull and a local notice
- [ ] Register a periodic sync tag `exchange-pull` (min interval 12 h) when the app is
      installed, storage exchange is on, and notifications are allowed; unregister
      otherwise. Reuse the reminder's registration path.
- [ ] In the worker: refresh the token where the provider allows; read the peers'
      outboxes only (no write, no decrypt: the worker cannot open sealed data without the
      unlocked profile). More records to me than last time -> one local notification per
      person, neutral because the kind is sealed: "<name> sent you something" (sk native).
- [ ] Settings shows one line when it is active: "When the browser allows, the installed
      app checks for news now and then." Nothing for Google or iOS.
- [ ] Check: `npm run check`; unit for the "anything new" check with a fake provider.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.

## Dropped - 2026-12-16
Owner: own cloud storage (Drive, Dropbox, OneDrive) is for backup and restore only, never an exchange; partner and family sharing, sync and notifications stay on the relay.
