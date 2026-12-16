# 56 - Find a feeling or need by a phrase

Spec: `.specify/home-and-records.md` (Finding words with the local model). Owner's
example: "I need my partner to be romantic" should find the relationship need `romance`
(what I miss) and the feelings behind it (longing, felt overlooked). Critical: AI
privacy - review subagent.

Depends on: 55-partner-profile-lock.md, 58-emotion-vocabulary.md
Parallel: yes
Touches: `src/domain/phrase-match.ts`, `src/domain/phrase-match.test.ts`, `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts`, `src/ai/suggest.test.ts`, `src/app/SearchPanel.svelte`, `.specify/ai-support.md`
Touch notes: `src/domain/` new `phrase-match.ts` (+ test), `src/ai/prompt.ts`, `src/ai/parse.ts`, `src/ai/suggest.ts` (+ test), `src/app/SearchPanel.svelte`, locales (aliases), `.specify/ai-support.md`.

### Step 1 - Phrase search [opus]
- [ ] Word matching: normalise (lower case, strip diacritics, simple suffix stemming
      for sk), match tokens against labels, glosses and `aliases` of concepts (they
      exist; plan 58 widened them), of `NEEDS` and of `RELATIONSHIP_NEEDS` (add
      `need.*.aliases` and `relNeed.*.aliases`, 3-8 per item, sk + en). Returns up to 5
      ids with scores; pure and tested with sk and en phrases, the owner's example
      included.
- [ ] Model (when on): prompt = the phrase + a candidate list `id: English label` of at
      most 40 items (the word-matching top 20 plus every family's top concepts plus the
      needs), so the 0.6B model gets a short list; output JSON `{ ids: string[<=3] }`
      validated against the list; invalid -> word matching only. The phrase is never
      stored, logged or put in an entry. Update `ai-support.md` (the one exception to
      "free text never reaches the model", why it is safe: on device, not stored).
- [ ] Search panel: a text field on top ("Describe it in your words"); results as drops
      (feelings) and beads (needs); a relationship need opens the partner type with it
      preselected in "what I miss", a general need opens family/around with it, a
      feeling marks it in the composer.
- [ ] Review subagent on the AI privacy part; Playwright MCP 390x844 with the owner's
      example in Slovak and English.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.
