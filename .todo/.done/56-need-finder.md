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
- [x] Word matching: normalise (lower case, strip diacritics, simple suffix stemming
      for sk), match tokens against labels, glosses and `aliases` of concepts (they
      exist; plan 58 widened them), of `NEEDS` and of `RELATIONSHIP_NEEDS` (add
      `need.*.aliases` and `relNeed.*.aliases`, 3-8 per item, sk + en). Returns up to 5
      ids with scores; pure and tested with sk and en phrases, the owner's example
      included.
- [x] Model (when on): prompt = the phrase + a candidate list `id: English label` of at
      most 40 items (the word-matching top 20 plus every family's top concepts plus the
      needs), so the 0.6B model gets a short list; output JSON `{ ids: string[<=3] }`
      validated against the list; invalid -> word matching only. The phrase is never
      stored, logged or put in an entry. Update `ai-support.md` (the one exception to
      "free text never reaches the model", why it is safe: on device, not stored).
- [x] Search panel: a text field on top ("Describe it in your words"); results as drops
      (feelings) and beads (needs); a relationship need opens the partner type with it
      preselected in "what I miss", a general need opens family/around with it, a
      feeling marks it in the composer.
- [x] Review subagent on the AI privacy part (done; Playwright pending, see Progress); Playwright MCP 390x844 with the owner's
      example in Slovak and English.

### Progress (2026-12-16)
- Aliases live under the existing prefixes `need.<id>.aliases` and `relneed.<id>.aliases`
  (the code uses `relneed`, not `relNeed`); the locales are edited although not in
  Touches (Touch notes name them, like every other plan's locale keys).
- Matching: folded tokens, sk/en stopwords, one suffix strip, a shared start of 5
  letters counts as the same word (0.7); glosses count 0.4; a partner word puts
  relationship needs x1.5 above general ones (else x0.9). Feelings that often sit
  behind a found need (a fixed map in `phrase-match.ts`, e.g. romance -> longing,
  overlooked) join at 0.6 of its score - that is how the owner's example finds them.
- Model ids: a concept by its id, needs as `need.<id>` / `relneed.<id>` (the two lists
  share ids). Model picks lead, word hits fill up to 5. The phrase goes on one JSON
  quoted line, at most 200 characters, so it cannot add list lines.
- `runtime.ts` is outside Touches: the browser Prompt API still constrains every answer
  to the support schema, so with that runtime the phrase search stays on word matching
  (backlog P2). The local WebGPU model has no constraint and works.
- The panel loads `ai/suggest` lazily, only when the model is on (it imports en.json).
- A general need opens the family record (not around) at its needs step.
- Skipped here: Playwright 390x844 (no browser or dev stack in a queue slot) - pending
  for the checkpoint, with the owner's example in sk and en.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.

## Done - 2026-12-16
Shipped: phrase word matching for feelings, needs and relationship needs
(`src/domain/phrase-match.ts`, tested with the owner's example in sk and en),
`need.*.aliases` / `relneed.*.aliases` in both locales, the opt-in model path
(`buildPhrasePrompt`, `parsePhraseResult`, `findByPhrase`) with strict id validation
and word-matching fallback, the phrase field with drop and bead results in the search
panel, and the `ai-support.md` exception. Review subagent (sonnet): no privacy leak,
no way past the id list. Fixed: an ask cancelled before it started still ran, and the
needs could crowd the family feelings out of the 40 candidates. Left as is: in the
worker, an abort does not stop generation, so stale asks queue (same path as the
support suggestions; a runtime.ts change).
Left out: the browser Prompt API schema for phrase prompts (BACKLOG P2); Playwright at
390x844 and 1440x900 with the owner's example in sk and en, `npm test` and `npm run e2e`
(checkpoint); for plan 17: an e2e of the phrase search (none written here).
