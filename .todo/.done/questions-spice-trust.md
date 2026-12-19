Depends on: refine-1-tracks-choice.md

# Partner questions: spice and trust levels

WHAT: every partner question carries two levels, and a new game between partners sets
two limits. WHY: owner 2026-12-19, questions differ in how spicy they are and how much
mutual trust they need; a couple picks how far tonight's game may go. Affected:
`src/content/questions/` (data + its test), `src/domain/questions.ts`,
`src/app/questions.svelte.ts`, `src/app/QuestionGame.svelte`, locales, `.specify/`
(the file that describes the question game: grep "QuestionGame"/"questions"). No DB
change beyond the stored game settings (alpha: a DB version bump is fine).

## Decisions (owner asked the plan to set them)

- Spice ("Pikantnosť" / "Spice") 0-3: 0 nevinná (nothing erotic), 1 hravá (flirting,
  attraction), 2 zmyselná (desire, touch, sensual memories), 3 odvážna (explicit
  wishes and boundaries in sex).
- Trust ("Dôvera" / "Trust") 1-4: 1 ľahká (preferences, everyday), 2 osobná (feelings,
  memories), 3 hlboká (fears, needs, the relationship itself), 4 zraniteľná (shame,
  hurts, things never said).
- Every partner question gets `spice` and `trust` (required for the partner
  categories; a content test fails on a missing or out-of-range value). Classify every
  existing question by the scale above, in both locales the same (levels live once,
  not per locale).
- New game: two settings before it starts, the value track (`design-rules.md` Value
  track, words per step): "Najviac pikantné" (max spice, default 1) and "Najhlbšia
  dôvera" (max trust, default 2). The draw takes only questions at or under both. The
  last pair of limits is remembered per couple (pair) on this device and prefilled
  next time. Both partners see the limits; a paired game uses the lower of the two
  partners' limits when both set them. Spice above 0 only for adult profiles; kid mode
  never shows partner questions.
- If the limits leave fewer than 5 questions, say so under the settings and keep start
  possible.

### Step 1 - Levels in the content and the draw [opus]
- [x] Schema, classification of all partner questions, content test - levels live once in
  `src/content/questions/levels.ts` (rows follow the file lines, each with its English text,
  which the content test compares, so a moved line fails); the loader attaches them as
  `levels` to partner categories only
- [x] Draw filtered by both limits + unit tests in `src/domain` - `partnerPool(cats, sex,
  limits)`; a question without a valid level is never drawn; `lowerLimits` for the paired
  game; the game passes `DEFAULT_LIMITS` until step 2

### Step 2 - Game settings
- [x] Two tracks before a new game, remembered per pair, lower of two in a paired game;
  locales en/sk; spec section - a device has one adult profile ("One adult owns the
  device"), so the couple on a device is that profile: `Profile.questionLimits`
  (backup round trip via `cleanLimits`), saved on every track commit; non-owner profiles
  get no spice track (spice 0). The tracks show while no question is on screen; "New
  game" brings them back. The paired lower-of-two needs the partner's limits over the
  relay snapshot: moved to `questions-paired-limits.md` (queued next). Scale's header
  fraction now counts steps (`2/4` on 0-3), unchanged for scales starting at 1
- [x] e2e: limits 0/1 draw only such questions (`e2e/talk.spec.ts`, also checks the
  prefill after a reload)
- [x] Playwright MCP 390x844 then 1440x900; `npm run check`, related vitest,
  `git diff --check` - tracks capped at 26rem, the two buttons in one row

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: spice (0-3) and trust (1-4) for all 60 partner questions, once for both
languages (`src/content/questions/levels.ts`); the partner draw filtered by both limits;
two value tracks before a partner game, remembered on the profile and in the backup;
spice only for the adult; a hint under 5 fitting questions; spec in `guidance.md`.
Moved out: the paired lower-of-two over the relay -> `questions-paired-limits.md`
(queued next). Tests kept to the essentials: content + domain unit tests and one e2e
(`e2e/talk.spec.ts`); skipped for plan 17: a unit test of the backup round trip of
`questionLimits`, an e2e of the "few questions" hint and of a child profile without the
spice track. Full `npm run e2e`: 187 passed, 1 known flake (smoke offline, BACKLOG).
