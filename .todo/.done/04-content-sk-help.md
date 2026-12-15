# 04 Slovak content and help center texts

Depends on: 03-content-model.md
Parallel: yes
Touches: src/content
Read: `.specify/emotion-model.md` (Languages), `.specify/product.md` (11 Help).

## Goal
Complete native Slovak for everything in `en.json`, and the markdown help in both
languages.

### Step 1 - sk.json and help [opus]
- [x] Note from 03: `sk.json` holds English copies of every model key (`family.*`,
      `concept.*`, `body.*`, `question.*`, `picture.*`, `blend.*`, `district.*`,
      `advice.*`) as placeholders; replace all of them, and add a test that no
      `sk.json` value under these prefixes equals its `en.json` value.
- [x] `sk.json`: every key of `en.json`, written in natural Slovak (informal "ty" for
      adults, simple words for kids). Where no 1:1 word exists, pick the nearest
      native label and put the nuance in `gloss`/`contrast`; record these cases in
      `src/content/README.md` (a short table: concept, EN, SK, note).
- [x] Help in both locales as markdown strings under `help.*`: How FeelTuner works;
      The system of emotions (families, intensity, appraisal in plain words, why
      precise naming helps and its limits); Mixed feelings; Your city (the metaphor,
      told once); What now and why (no toxic positivity); Five universal questions;
      For kids and parents; Partner and family sharing; Your data stays here; Language
      note (records stay identical, wording may differ). Headings, subheadings, bold.
- [x] Parity test passes; a test that every help string parses with the allowed
      markdown subset only.

## Finish
`npm run check`, `npm test`. Read 15 random SK texts side by side with EN and fix any
literal-translation phrasing.

## Progress
- Slovak is native "ty" with the generic masculine where grammar needs a gender;
  feeling labels that would be gendered participles became gender-free phrases
  ("Ľúbia ma", "Odmietli ma", "Nestačím"), body states became nouns. Table of
  non-1:1 labels in `src/content/README.md`.
- `nostalgia` is "Clivota" (native word), so no model value equals English.
- Help is one markdown page per key `help.<topic>` (10 topics). The subset (title,
  `##`/`###`, paragraphs, `-`/`1.` lists, `**bold**`) is defined and tested in
  `src/content/locales.test.ts`; plan 10's renderer must accept exactly this.
- The "five universal questions" had no spec text: they follow the question graph's
  root order (pleasant, energy, direction, control, focus + time), with a body check
  first.
- Tests live in `src/content/locales.test.ts` (Touches is `src/content` only).

## Done - 2026-12-15
Shipped: complete native `sk.json` (all model placeholders replaced), help center in
EN and SK, tests for "no English copy under model prefixes", help topic parity and the
markdown subset. Verified: `npm run check`, `npm test` (24 tests), `git diff --check`,
15 random SK/EN pairs read side by side (one literal phrase fixed). Nothing left out;
no UI changed, so no e2e.
