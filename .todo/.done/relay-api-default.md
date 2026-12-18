# Relay default api.feeltuner.com, registration by approval

Owner (2026-12-18): `https://api.feeltuner.com` is the primary backend; with no own server typed
it works with nothing else entered. Self-registration on the server is switched by the owner
(`closed` / `approval` / `open`, now `approval`); people also register and pay on
`https://account.feeltuner.com`.

Touches: `src/sync/crypto.ts`, `src/sync/crypto.test.ts`, `src/sync/relay-backup.ts`,
`src/app/RelaySettings.svelte`, `src/content/locales/`, `docs/server-api.md`,
`.specify/privacy-sharing.md`, `e2e/`

Decisions:
- `DEFAULT_RELAY_URL = 'https://api.feeltuner.com'`; the "own server" prefill and the
  `typedRelayUrl` test use `api.feeltuner.com`. A stored `feeltuner.pazin.sk` is left as is (that
  name keeps working; alpha, no migration).
- Server answers (contract, write into `docs/server-api.md` "Backup accounts"):
  `GET /v1/registration` -> `{ mode }`; `POST /v1/accounts` -> `202 { status: "pending" }` in
  `approval` mode, `403 registration_closed` in `closed`; `POST /v1/sessions` with the right key
  of a waiting account -> `403 account_pending`. One line that the account portal and payments
  live on `account.feeltuner.com`, outside the client, and payment covers server storage, sync and
  notifications only.
- `startRelayBackup`: `202` -> outcome `pending`: keys are not kept, the backup stays off on the
  device; `registration_closed` -> outcome `closed`; a `name_taken` login answering
  `account_pending` -> `pending`. `logIn` maps `account_pending` to reason `pending` (restore).
- RelaySettings: `pending` -> a status line "Request sent. The account waits for approval; turn the
  backup on again with the same name and password once approved." `closed` -> "New accounts are
  not open right now." Both add a link `account.feeltuner.com` (opens in a new tab) only when the
  relay is the default one. SK written natively, EN; keys under `relayBackup.`.
- `.specify/privacy-sharing.md` "Relay server (opt-in)": default `https://api.feeltuner.com`;
  accounts may wait for the owner's approval; payment happens on `account.feeltuner.com`. Replace
  the outdated "No accounts and no payment yet" sentence.
- The relay stays opt-in (spec): "default" means the address used when it is turned on.

### Step 1 - Default, pending and closed outcomes
- [x] Code, texts, docs, spec as above.
- [x] Unit: `relay-backup` outcomes for 202, 403 `registration_closed`, 403 `account_pending`
      (mocked fetch); `crypto.test.ts` default.
- [x] E2E: one spec with a routed relay answering `202 pending`: turning the backup on shows the
      waiting line and the link; 390x844 then 1440x900 by Playwright MCP on the dev server.
- [x] `npm run check`, related vitest, `git diff --check`.

## Finish
`npm test`, `npm run e2e` (relay/backup specs and the new one), then the commit with hooks.

## Done - 2026-12-18
Default relay is `https://api.feeltuner.com`; `startRelayBackup` returns `pending` (202, or a taken name whose login answers `account_pending`) and `closed` (`registration_closed`) without keeping keys; `logIn` maps `account_pending` to `pending`; RelaySettings shows the EN/SK status lines and the `account.feeltuner.com` link on the default relay only. Spec and `docs/server-api.md` updated. Tests: unit (outcomes, default), one e2e with a routed 202 relay (mobile and desktop projects). Left out: the Playwright MCP look at 390x844/1440x900 (the e2e runs both viewports; the status line is plain text); the client does not call `GET /v1/registration`, it is only documented.
