# 04 Slovak content and help center texts

Depends on: 03-content-model.md
Parallel: yes
Touches: src/content
Read: `.specify/emotion-model.md` (Languages), `.specify/product.md` (11 Help).

## Goal
Complete native Slovak for everything in `en.json`, and the markdown help in both
languages.

### Step 1 - sk.json and help [opus]
- [ ] Note from 03: `sk.json` holds English copies of every model key (`family.*`,
      `concept.*`, `body.*`, `question.*`, `picture.*`, `blend.*`, `district.*`,
      `advice.*`) as placeholders; replace all of them, and add a test that no
      `sk.json` value under these prefixes equals its `en.json` value.
- [ ] `sk.json`: every key of `en.json`, written in natural Slovak (informal "ty" for
      adults, simple words for kids). Where no 1:1 word exists, pick the nearest
      native label and put the nuance in `gloss`/`contrast`; record these cases in
      `src/content/README.md` (a short table: concept, EN, SK, note).
- [ ] Help in both locales as markdown strings under `help.*`: How FeelTuner works;
      The system of emotions (families, intensity, appraisal in plain words, why
      precise naming helps and its limits); Mixed feelings; Your city (the metaphor,
      told once); What now and why (no toxic positivity); Five universal questions;
      For kids and parents; Partner and family sharing; Your data stays here; Language
      note (records stay identical, wording may differ). Headings, subheadings, bold.
- [ ] Parity test passes; a test that every help string parses with the allowed
      markdown subset only.

## Finish
`npm run check`, `npm test`. Read 15 random SK texts side by side with EN and fix any
literal-translation phrasing.
