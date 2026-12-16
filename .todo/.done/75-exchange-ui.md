# 75 - Pairing and news through own storage, in the UI

Design: `.research/own-storage-exchange.md`. The person pairs as today; with storage
connected, the card also carries the outbox link, and people shows what came since the
last look and when each person last looked.

Depends on: 74-outbox-exchange.md
Touches: `src/sync/crypto.ts` (card field `outbox`), `src/data/peers.ts`,
`src/app/People.svelte`, `src/app/PeopleNews.svelte`, `src/app/StorageSettings.svelte`,
the pairing views, `src/app/RelaySettings.svelte`, locales, `e2e/exchange.spec.ts`.

### Step 1 - Card, link pairing, people view
- [ ] Pairing card gains `outbox` (provider id + link) when the profile has an outbox; a
      peer's outbox is saved like `relay`. Pairing again with the same key updates it.
- [ ] Pairing at a distance: "Send an invitation" shares a link
      `https://feeltuner.com/#pair=<card in base64url>` (card in the fragment, never sent
      to a server) through the share sheet; opening it starts pairing; the six-digit
      safety code is compared on the phone or in a call before the pair is saved (both
      sides confirm). QR stays as today.
- [ ] People: per person a small line "via your storage" / "via relay", "Looked 17 h ago"
      from their `seen`, and "3 new since your last look" until opened. News since the
      last look is listed first, oldest to newest.
- [ ] Help call and talk request to a storage-only peer say before sending: "<name> sees it
      when they open the app." (no push). Answers and boundary cards show alike.
- [ ] Settings "My storage" shows "Exchange with your people: on" and the people reached
      this way; turning it off stops writing and deletes the own outbox file.
- [ ] Check: `npm run check`; e2e with two fake accounts at 390x844: pair by link with the
      safety code, A sends a talk request, B opens people and sees it with "new", A sees
      "Looked just now"; Playwright MCP look at 390x844 and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e -- exchange people relay`, `git diff --check`;
move to `.todo/.done/`.

## Dropped - 2026-12-16
Owner: own cloud storage (Drive, Dropbox, OneDrive) is for backup and restore only, never an exchange; partner and family sharing, sync and notifications stay on the relay.
