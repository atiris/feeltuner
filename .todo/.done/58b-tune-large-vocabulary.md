# 58b - Question engine and tests for the 132-concept vocabulary

Spec: `.specify/emotion-model.md` (Question graph, Tree), `.specify/wellbeing.md`
(Emotion vocabulary). Plan 58 grew the model from 59 to 132 concepts; the model and
locale tests are green, but tests outside its Touches still assume the small model.

Depends on: 58-emotion-vocabulary.md
Touches: `src/domain/tune.ts`, `src/domain/tune.test.ts`, `src/domain/composer.test.ts`, `src/domain/journal.test.ts`, `src/app/face.ts`, `src/app/face.test.ts`
Touch notes: `src/domain/tune.ts` (+ test), `src/domain/composer.test.ts`, `src/domain/journal.test.ts`; `src/content/model.json` tags only if the engine fix needs them (then also run `npx vitest run src/domain/model.test.ts`).

Failing after 58 (`npx vitest run src/domain`):
- `tune.test.ts`: gratitude is not in the result after 4 questions (close, felt_heard,
  felt_loved win); shame and loneliness are no longer narrowed to their family. Raising
  `SPLIT_POOL` to 32 or 48 fixes gratitude and shame but breaks frustration and keeps
  loneliness failing: the engine needs a real change (e.g. ask the family question
  earlier, or split by family weight), not a constant. Keep 4 adult questions at most.
- `composer.test.ts`: the loss layer now has `tired_of_it` as a top feeling, the
  dejection arc has `discouraged`: update the expected lists (data is right).
- `journal.test.ts`: "nervous" is now its own concept (anxiety lost that alias) and
  "longing" is now a concept (loneliness lost the alias; sk "tuzba" now finds
  `longing`): update the expectations to the new concepts.

### Step 1 - Engine and expectations [opus] - done
- [x] Fix the Tune engine so every case in `tune.test.ts` passes with the 132 concepts.
- [x] Update `composer.test.ts` and `journal.test.ts` expectations, and `src/app/face.test.ts` (new core `longing` makes 9 cores: the count and the unique-face check need a face for it).
- [x] `npx vitest run src/domain` green.

Decisions: the engine never asked a family question any more (tag questions split the
top-16 pool better). Now (1) the split is measured over the whole weight (no
`SPLIT_POOL`), (2) a question with split score >= `MIN_SPLIT` 0.5 counts as useful and
useful questions go in decision-map stage order (valence, energy, family, tags), and
(3) at an equal share the broader feeling (fewer parent steps) ranks first. Simulated
over all 132 concepts: the result misses the target's family for 10 (was 37); the exact
target is in the top 3 for 43 (was 48) - 4 yes/no answers cannot pin 132, the composer
refines. An entropy-gain score and larger pools were tried and were worse. `longing`
keeps the default connection face (a slight down mouth): it is already unique, no
`face.ts` change. Journal alias test now uses `apprehensive` -> anxiety.

### Step 2 - UI check at 390x844 [sonnet] - done
Result: all 10 families unfold (4-6 concepts each); sk search finds natesenie, odcudzenie,
tuzba, nervous; city loads; no horizontal overflow at 390 and 1440, 0 console errors.
English "left out" finds nothing in the sk UI (expected).
- [x] Playwright MCP (plan 58 could not run a browser): unfold every family in the
      composer, search a few new words in en and sk (natesenie, odcudzenie, left out),
      open the city; no overflow, Slovak labels fit; then 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e -- composer journal city`, `git diff --check`;
move to `.todo/.done/`.

## Done - 2026-12-17
Tune engine and test expectations fixed for the 132 concepts; UI checked at 390 and 1440. Left out: the journal "long journal" e2e fails on main independent of this plan (already in .todo/BACKLOG.md).
