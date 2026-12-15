# 13 Partner and family sharing, intimate diary

Depends on: 12-profiles-kids-guest.md
Read: `.specify/privacy-sharing.md` (Share levels, Partner and family exchange),
`.specify/product.md` (Core experience 10).

## Goal
Share chosen parts of my inner state with a partner or family on another device
without any server, and keep a separate locked intimate diary.

### Step 1 - Share levels, needs, intimate diary
- [ ] Share level per entry in the save sheet (default from the profile setting) and
      in entry detail; "let's talk about this" flag at level `full`.
- [ ] "What helps me now": needs chips (quiet presence, touch / hug, words of
      appreciation, help with tasks, time together, space alone, to be heard) on an
      entry and as a current status.
- [ ] Intimate diary (`#/intimate`, reached from settings, not from the menu): PIN
      gate (owner PIN), entries with mood and energy before/after, closeness vs
      distance, desire, tiredness/stress, note; excluded from stats, city, journal,
      child and guest views and plain export; content encrypted at rest with a key
      derived from the PIN.

### Step 2 - Pairing and snapshot exchange [opus]
- [ ] `src/sync/crypto.ts`: ECDH P-256 key pair per profile, pairing payload,
      AES-GCM snapshot encryption; tests with round trips and tampering.
- [ ] `src/sync/qr.ts`: QR generation (small library), compressed payload
      (CompressionStream deflate + base64url), split into numbered parts when large;
      scanning via `BarcodeDetector` with a JS decoder fallback; tests for codec.
- [ ] Pairing flow: both show and scan a QR; peers stored with name and color.
- [ ] Send snapshot: builds only what share levels allow (district, shared feelings,
      needs, talk requests); QR or Web Share file. Receive: scan or open file; the
      "people close to me" view shows each peer's latest state, its time, and
      "what can we do from our position" from `for_close` content.
- [ ] e2e: two browser contexts pair and exchange a snapshot via the file path.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: share levels,
intimate diary lock, peer view; screenshots judged by a Sonnet subagent.
