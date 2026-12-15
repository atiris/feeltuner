# 13 Partner and family sharing, intimate diary

Depends on: 12-profiles-kids-guest.md
Read: `.specify/privacy-sharing.md` (Share levels, Partner and family exchange),
`.specify/product.md` (Core experience 10).

## Goal
Share chosen parts of my inner state with a partner or family on another device
without any server, and keep a separate locked intimate diary.

### Step 1 - Share levels, needs, intimate diary
- [x] Share level per entry in the save sheet (default from the profile setting) and
      in entry detail; "let's talk about this" flag at level `full`.
- [x] "What helps me now": needs chips (quiet presence, touch / hug, words of
      appreciation, help with tasks, time together, space alone, to be heard) on an
      entry and as a current status.
- [x] Intimate diary (`#/intimate`, reached from settings, not from the menu): PIN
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

## Progress
- Step 1 done. Decisions: diary key is a random AES key wrapped by a PBKDF2 key of the
  owner PIN (PIN change rewraps, entries untouched); the owner PIN cannot be removed
  while a diary exists (delete the diary first); the key lives in memory only and is
  locked on leaving the route and on profile switch. "Shared explicitly to one partner"
  for diary entries is left to step 2 (not built). Share fields are hidden in kid and
  guest sessions.
- Second view on the diary (opus subagent): fixed a PIN change that could orphan the key
  (rewrap and new PIN hash now share one transaction), PIN removal guarded in the store,
  a wrong-key unlock returns a failed try instead of throwing, and an unlock finishing
  after a lock is dropped. Accepted: a 4-digit PIN is brute-forceable offline from a
  copy of the database (210k PBKDF2 rounds only slow it).
