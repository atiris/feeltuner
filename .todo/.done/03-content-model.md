# 03 Emotion model and English content

Depends on: 01-foundation.md
Parallel: yes
Touches: src/content, src/domain
Read: `.specify/emotion-model.md`, `.specify/product.md` (Core experiences 2, 6, 8).

## Goal
The language-neutral model and complete English texts that Tune, the city, what-now
and kids mode run on.

### Step 1 - model.json, types and English texts [opus]
- [x] `src/domain/model.ts`: types for concept, family, appraisal tags, level, body
      state, question, answer effect, blend, district, advice; loader that validates
      `model.json` at startup in dev and in tests.
- [x] `src/content/model.json`: ~45 concepts across the 9 families, ~8 body/need
      states, the question graph (root order and weights per emotion-model.md,
      including kid picture questions), ~20 curated blends, 6 districts with neighbors,
      colors per family (OKLCH) with per-concept shifts.
- [x] `en.json` content: for each concept `label`, `gloss` (one sentence), `kid`
      (one short kid sentence for core concepts), `example`, `contrast` (how it differs
      from its nearest neighbor), `aliases`; question texts (adult and kid), `dont_know`
      explanations with contrasting examples; blend names and meanings; district names
      and descriptions; what-now per concept and district: `tells` (what it signals),
      `why` (why a small move helps, no toxic positivity), 2-3 `steps` tagged by goal
      (body, understand, express, redirect, anchor), `for_close` (what to do when it is
      someone else's feeling).
- [x] Coverage cross-check against the Daylio image named in emotion-model.md
      (fetch the page; list its emotions; add any missing concept that fits a family;
      record the comparison in `src/content/README.md`; copy nothing).
- [x] Tests: every concept reachable by some answer path within 4 questions; every
      blend and district references existing ids; every concept has full English text.

Progress and decisions:
- Locale keys stay flat strings (the i18n catalog type and the parity test need
  string values): `concept.<id>.label`, `advice.<concept|district>.<id>.step.<goal>`,
  ...; one builder, `textKeys` in `model.ts`. Aliases are one comma-separated string.
- `sk.json` holds English copies of all 767 model keys as placeholders, because the
  i18n catalog type requires identical keys; plan 04 replaces them with Slovak.
- 55 concepts (spec says about 45): the Daylio check added `stress`, `inadequacy`,
  `confidence`, `betrayed`. 8 core concepts for kids: fear, worry, anger, disgust,
  sadness, joy, calm, surprise.
- Question answers are multiplicative re-weighting: each question has a matcher
  (families, levels, valence/arousal ranges, tags, `any` for OR) and per-answer
  factors for concepts in/out of it (`DEFAULT_EFFECTS`, overridable, `maybe` can use
  its own matcher); `dont_know` changes nothing. `answerFactor` is the shared
  semantics for the tune engine (plan 07). `next` lists the allowed follow-ups;
  the engine picks among them. Concepts start at `LEVEL_PRIOR` (core 1, extended
  0.9, deep 0.75); reachability = top 3 (ties count against) on some path.
- Districts own concepts by a first-match matcher (negative connection feelings
  live on mirror street, positive ones in the harbor); neighbors must be mutual.
- Concept color = family OKLCH + 0.025 L per valence step + 0.015 C per arousal step
  above 2 + optional `shift`. Family hues mirror `theme.css` (backlog: one source).
- Blends get name and meaning only; their what-now is left to plan 10 (combine the
  two concepts' advice), as this plan lists what-now for concepts and districts.
- Self-review of texts done while writing (plain words, one-sentence glosses, no
  "just be positive"); hopelessness and emptiness point to professional help.

## Finish
`npm run check`, `npm test`. A short self-review of 10 random concepts for clarity and
plain language; fix weak texts.

## Done - 2026-12-15
Shipped: `src/domain/model.ts` (types, matcher and answer semantics, color, district
lookup, text-key builder, validator; `model` validated in dev and tests),
`src/content/model.json` (9 families, 55 concepts, 8 body/need states, 21 adult and 6
kid picture questions, 21 blends, 6 districts, advice step goals), 767 English
texts in `en.json` (Slovak placeholders in `sk.json` for plan 04),
`src/content/README.md` with the Daylio coverage table, `src/domain/model.test.ts`
(validity, broken-reference detection, adult and kid reachability, district
membership, English completeness).
Skipped tests for plan 17: per-field validator cases beyond one broken-reference
test, color derivation bounds.
Backlog: family hues defined in three places (P3).
