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
- [ ] Snapshot field + clean on receive + unit test
- [ ] Game uses the lower of both, shows the partner's line; locales en/sk; spec
- [ ] e2e: a received partner limit narrows the draw (fixture snapshot)

## Finish

`npm run check`, `npm test`, `npm run e2e`; move to `.done/`, commit.
