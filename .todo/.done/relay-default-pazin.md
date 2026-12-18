# relay-default-pazin - Default relay https://feeltuner.pazin.sk, login names from 1 character

Owner (2026-12-18, verbatim, shortened): "... čiže asi niekde na feeltuner.pazin.sk a potom ui
nastaviť aby používal toto ako backend" / "na testovanie aplikácie potom v backende vytvor
používateľov "i", "j", "k" a "l""

The relay now lives at `https://feeltuner.pazin.sk`; `api.feeltuner.com` does not exist. The relay
accepts login names of 1-32 characters, so the test accounts `i j k l` work; the client must
accept them too. Nothing about how the relay is hosted goes into this repository.

Depends on: nothing
Touches: `src/sync/crypto.ts`, `src/sync/crypto.test.ts`, `src/app/RelaySettings.svelte`,
`src/sync/relay-backup.ts`, `src/sync/relay-backup.test.ts`, `src/content/locales/en.json`,
`src/content/locales/sk.json`, `docs/server-api.md`, `.specify/privacy-sharing.md`

### Step 1 - Address and name rule [haiku]
- [x] `DEFAULT_RELAY_URL` = `https://feeltuner.pazin.sk`; the "Vlastný server" / own-server
      prefill in `RelaySettings.svelte` (`address = 'api.feeltuner.com'`) becomes
      `feeltuner.pazin.sk`; `crypto.test.ts` expectation follows.
- [x] Login name rule `^[a-z0-9._-]{1,32}$` in `src/sync/relay-backup.ts` (`NAME`); hint
      `relayBackup.nameHint` EN "1 to 32 characters: ..." and SK "1 až 32 znakov: ..."; a unit test
      that `i` is accepted and 33 characters are not; `docs/server-api.md` name rule `{1,32}`.
- [x] Help and settings texts (EN and SK): grep `api.feeltuner` in `src/content/` and `src/app/`;
      any relay address shown to people becomes `feeltuner.pazin.sk` (the app's own site
      `https://feeltuner.com` stays).
- [x] `.specify/privacy-sharing.md` (Relay server): default relay `https://feeltuner.pazin.sk`;
      login names 1-32 characters.
- [x] Check: `rg -n "api\.feeltuner" src docs .specify` finds nothing; `npm run check`;
      `npx vitest run src/sync/crypto.test.ts src/sync/relay-backup.test.ts`.

## Finish
`npm test`, `npx playwright test e2e/relay.spec.ts`, `git diff --check`; move to `.todo/.done/`.

## Done - 2026-12-18
Shipped: default relay `https://feeltuner.pazin.sk` (DEFAULT_RELAY_URL, own-server prefill, privacy-sharing spec, server-api doc); login names 1-32 characters (NAME regex, EN/SK hint, unit test incl. `i` and 33 chars rejected).
Decision: the relay host is not named anywhere else in the repo; the e2e relay specs use a local relay and needed no change.
Left out: nothing.
