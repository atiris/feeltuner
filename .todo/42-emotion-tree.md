# 42 - Emotion tree: parents, similar feelings, family ring

The new composer (plan 44) unfolds feelings in layers (sadness -> depression ->
emptiness) and offers close feelings for a quick correction. The model has families
and levels but no tree.

Parallel: yes
Touches: `src/content/model.json`, `src/domain/model.ts` (+ test), `src/content/locales/*.json`
(only for new concepts), `.specify/emotion-model.md`.

### Step 1 - Tree and similarity [opus]
- [ ] Every concept gets `parent` (a concept id, or none for a family's top feelings)
      and `similar` (1-4 concept ids, any family: feelings a person might confuse it
      with, e.g. emptiness ~ loneliness, numbness; anger ~ frustration, hurt). The
      existing `contrast` stays. Depth at most 3 below the family (family -> top ->
      finer -> finest). Kid mode shows only `core` concepts, so every `core` concept
      is a top or has a `core` parent.
- [ ] Fill gaps the owner's example shows: emptiness, worthlessness, vulnerability,
      despair, hurt, depression-as-a-feeling ("skleslosť" in sk, not a diagnosis),
      under loss; add other missing ones only where a parent would otherwise have a
      single child. New concepts get full texts in en and sk (written natively), as
      existing ones do (meaning, example, what-now).
- [ ] Family ring: `families` get an `order` around a circle by valence and arousal, so
      neighbours are close in feeling (threat, obstacle, rejection, social, loss, calm,
      connection, approach, mixed - adjust if a better circle exists); neighbours are
      the two adjacent in the ring. Body and need states form a tenth ring section
      "Telo a potreby" placed next to loss (owner wants tiredness pickable beside feelings,
      still stored in `bodyStates`).
- [ ] `model.ts`: `childrenOf`, `similarOf`, `ringNeighbours`; tests: no cycles, every id
      resolves, depth <= 3, every concept reachable, every core concept reachable in kid mode.
- [ ] `.specify/emotion-model.md`: the tree, similar, ring (WHAT and WHY).

## Finish
`npm run check`, `npm test`, `git diff --check`; push.
