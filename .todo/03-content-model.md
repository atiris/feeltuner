# 03 Emotion model and English content

Depends on: 01-foundation.md
Parallel: yes
Touches: src/content, src/domain
Read: `.specify/emotion-model.md`, `.specify/product.md` (Core experiences 2, 6, 8).

## Goal
The language-neutral model and complete English texts that Tune, the city, what-now
and kids mode run on.

### Step 1 - model.json, types and English texts [opus]
- [ ] `src/domain/model.ts`: types for concept, family, appraisal tags, level, body
      state, question, answer effect, blend, district, advice; loader that validates
      `model.json` at startup in dev and in tests.
- [ ] `src/content/model.json`: ~45 concepts across the 9 families, ~8 body/need
      states, the question graph (root order and weights per emotion-model.md,
      including kid picture questions), ~20 curated blends, 6 districts with neighbors,
      colors per family (OKLCH) with per-concept shifts.
- [ ] `en.json` content: for each concept `label`, `gloss` (one sentence), `kid`
      (one short kid sentence for core concepts), `example`, `contrast` (how it differs
      from its nearest neighbor), `aliases`; question texts (adult and kid), `dont_know`
      explanations with contrasting examples; blend names and meanings; district names
      and descriptions; what-now per concept and district: `tells` (what it signals),
      `why` (why a small move helps, no toxic positivity), 2-3 `steps` tagged by goal
      (body, understand, express, redirect, anchor), `for_close` (what to do when it is
      someone else's feeling).
- [ ] Coverage cross-check against the Daylio image named in emotion-model.md
      (fetch the page; list its emotions; add any missing concept that fits a family;
      record the comparison in `src/content/README.md`; copy nothing).
- [ ] Tests: every concept reachable by some answer path within 4 questions; every
      blend and district references existing ids; every concept has full English text.

## Finish
`npm run check`, `npm test`. A short self-review of 10 random concepts for clarity and
plain language; fix weak texts.
