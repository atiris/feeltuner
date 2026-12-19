Depends on: questions-spice-trust.md

# Partner questions: the paired partner's limits

WHAT: when the owner is paired with a partner who set their own question limits, the
partner game uses the lower of the two (spice and trust each). WHY: owner 2026-12-19
(`questions-spice-trust.md` Decisions): "a paired game uses the lower of the two
partners' limits when both set them"; a device has one adult profile, so the other
partner's limits can only come from their own device over the relay. Affected: the
shared snapshot (`src/domain/share.ts`, `src/sync/`), `src/app/QuestionGame.svelte`,
locales, `.specify/privacy-sharing.md` and `.specify/guidance.md` (Question game).

## Decisions (already set)

- Domain is ready: `lowerLimits(a, b?)`, `cleanLimits`, `ownLimits` in
  `src/domain/questions.ts`; the profile keeps `questionLimits`.
- The limits travel only to a paired person in the partner circle, inside the existing
  sealed snapshot; a received value passes `cleanLimits`, anything else is ignored.
- The game shows both: the own tracks, and under them one line "Partner: hravé, osobná"
  when the partner's limits apply; the draw uses `lowerLimits`.
- Critical area (sharing, crypto): run the second-view review subagent.

### Step 1 - Limits in the snapshot and the game [opus]
- [x] Snapshot field + clean on receive + unit test
- [x] Game uses the lower of both, shows the partner's line; locales en/sk; spec
- [x] e2e: a received partner limit narrows the draw (fixture snapshot)

Decisions while implementing:
- Peers had no circle, so "the partner circle" became a per-peer mark: `Peer.partner`,
  set by a "My partner" switch on the peer card in People (owner profile with the partner
  part on), at most one per profile (`markPartner`). Limits are sealed only into the
  snapshot for the marked peer, only when the owner stored limits; the game takes received
  limits only from the peer the reader marked. Both sides mark each other.
- The mark travels in the encrypted backup (`cleanPeer`) and survives re-pairing.
- Changing the limits in the game, and marking or unmarking, call `shareOut` (relay only),
  so an unmarked ex-partner's next snapshot carries no limits.
- The e2e pairs two real devices through files instead of a fixture snapshot: received
  snapshots are vault-sealed, a real hand-over is simpler and covers the whole path.
- Second-view review (sonnet): two confirmed defects fixed (backup dropped the mark;
  unmarking did not re-share).

## Finish

`npm run check`, `npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: a "My partner" mark on a paired person (People), the owner's question limits
sealed only into the marked partner's snapshot, cleaned on receive, the partner game
drawing by the lower of both with a "Partner: ..." line under the tracks; en/sk texts;
privacy-sharing and guidance specs. Verified: check, unit tests, full e2e (one smoke
offline test failed once under load and passed on re-run).
Skipped tests for plan 17: a backup round trip of the partner mark; the game picking up
a snapshot that arrives while it is open (it reads the partner's limits on open).
Left as is: turning the partner part off sends no snapshot by itself; the next share
(an entry, a needs status, a limits change) drops the limits for the partner.
