# 56 - Find a feeling or need by a phrase

Spec: `.specify/home-and-records.md` (Finding words with the local model). Owner's
example: "I need my partner to be romantic" should find the need `romance` (toward the
partner) and the feelings behind it (longing, felt overlooked).

Depends on: 55-partner-profile-lock.md
Touches: `src/domain/` new `phrase-match.ts` (+ test), `src/ai/prompt.ts`, `src/ai/parse.ts`,
`src/ai/suggest.ts` (+ test), `src/app/SearchPanel.svelte`, `src/content/model.json`
(aliases), locales, `.specify/ai-support.md`.

### Step 1 - Phrase search [opus]
- [ ] `longing` concept: add if missing (family `connection`, valence -1,
      arousal 2, similar: loneliness, felt_overlooked; sk "túžba"/"clivota" chosen by
      the gloss) with texts and what-now; tree rules of `emotion-model.md` hold.
- [ ] Word matching: normalise (lower case, strip diacritics), match tokens against
      labels, glosses and new `aliases` per concept and need in each locale (sk + en, 3-8
      aliases each for needs and the 20 most common concepts). Returns up to 5 ids with
      scores; pure and tested with sk and en phrases, the owner's example included.
- [ ] Model (when on): prompt = the phrase + the candidate list `id: English label`
      (concepts + needs); output JSON `{ ids: string[<=3] }` validated against the list;
      invalid -> word matching only. The phrase is never stored, logged or put in an
      entry. Update `ai-support.md` (the one exception to "free text never reaches the
      model", why it is safe: on device, not stored).
- [ ] Search panel: a text field on top ("Describe it in your words"); results as drops
      (feelings) and beads (needs); a need opens the partner/family/around type with it
      preselected, a feeling marks it in the composer.
- [ ] Review subagent on the AI privacy part; Playwright MCP 390x844 with the owner's
      example in Slovak and English.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.
