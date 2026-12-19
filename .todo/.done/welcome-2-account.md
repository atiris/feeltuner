Depends on: welcome-1-steps.md

# Welcome wizard 2 - local or account (5, 6, 6b)

WHAT: the last welcome steps of the canvas
https://claude.ai/artifact/72TJxYH4bzc4GS5PbVnWxR (frames 5, 6, 6b) on the frame built by
`welcome-1-steps.md` (top row Back/Skip, panel, Misty's bubble, `.specify/design-rules.md`
"Welcome wizard"). WHY: the owner wants the account offered once, calmly, with the
recommendation to start free. Affected: `src/app` (`FirstRun`, relay sign-in from
`RelaySettings`), locales `en`/`sk`, `e2e/firstrun.spec.ts`. No DB change; the relay
contract is used as it is (`.specify/privacy-sharing.md`).

## Decisions

- 5 "Lokálne, alebo s kontom?": the 15 px line that the app works fully on the device,
  free; four rows of what the paid account adds (partner sharing at once, server
  reminders with the app closed, sync between devices, automatic backups), each with a
  22 px stroke icon in `--icon` (no feeling hues); a card with the monthly price
  ("[CENA]" until the backend serves it: read it from the relay if an endpoint exists,
  else hide the price card and note it in the backlog); the recommendation line; two
  pills: "Registrácia" (secondary) and "Lokálny režim" (primary, finishes the welcome).
  Misty: "Teší ma, {name}. Ešte posledná vec."
- "Registrácia" opens `https://account.feeltuner.com` (outside the app, same tab) with a
  return address to the app; the app keeps the welcome state (name, vocabulary,
  features, AI pick) in the settings store before leaving, so the return resumes it.
- Return with the account name in the address -> 6: "Registrácia prebehla / Prihlás sa
  ku kontu", name prefilled, password, "Prihlásiť sa" (primary) through the relay
  sign-in; the 13 px line that sign-in stays until sign-out and the PIN only locks the
  screen. Success applies the welcome choices and finishes on home.
- Cancelled or failed return -> 6b: "Registrácia sa nedokončila", what happened (nothing
  created, nothing paid, the name is kept), "Registrácia" again or "Lokálny režim".
- Sign-in never logs out by itself: use the relay's refresh path as it is; if the relay
  client has no refresh token rotation, add a backlog line instead of building it here.

### Step 1 - Steps 5, 6, 6b and the return from registration
- [x] Account step (5) with the price card or its fallback
- [x] Leave and resume: store the welcome state, parse the return, route to 6 or 6b
- [x] Sign-in (6) through the relay; failure (6b)
- [x] Locales en/sk; e2e: local path finishes; a faked return opens 6 with the name
- [x] Check 390x844 then 1440x900 with the playwright MCP; `npm run check`,
  `npx vitest run src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

- Price card hidden: plan prices (`GET /v1/billing`) need a session token, no public
  endpoint; backlog line. The portal does not yet handle `?return=` either (same line); the
  client side of the contract is in `docs/server-api.md`.
- Sign-in: `signInRelayBackup` logs into the existing account (never registers), merges its
  latest backup and keeps the keys; the token is fetched again from the stored keys, so the
  sign-in never ends by itself and needs no refresh-token rotation. The relay for sharing is
  turned on with it.
- Skipped tests (for plan 17): no e2e of a real sign-in against a relay (needs a portal-made
  account); only the faked returns to 6 and 6b.
