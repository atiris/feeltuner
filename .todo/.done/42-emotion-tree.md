# 42 - Emotion tree: parents, similar feelings, family ring

The new composer (plan 44) unfolds feelings in layers (sadness -> depression ->
emptiness) and offers close feelings for a quick correction. The model has families
and levels but no tree.

Parallel: yes
Touches: `src/content/model.json`, `src/domain/model.ts` (+ test), `src/content/locales/*.json`
(only for new concepts), `.specify/emotion-model.md`.

### Step 1 - Tree and similarity [opus]
- [x] Every concept gets `parent` (a concept id, or none for a family's top feelings)
      and `similar` (1-4 concept ids, any family: feelings a person might confuse it
      with, e.g. emptiness ~ loneliness, numbness; anger ~ frustration, hurt). The
      existing `contrast` stays. Depth at most 3 below the family (family -> top ->
      finer -> finest). Kid mode shows only `core` concepts, so every `core` concept
      is a top or has a `core` parent.
- [x] Fill gaps the owner's example shows: emptiness, worthlessness, vulnerability,
      despair, hurt, depression-as-a-feeling ("skleslosť" in sk, not a diagnosis),
      under loss; add other missing ones only where a parent would otherwise have a
      single child. New concepts get full texts in en and sk (written natively), as
      existing ones do (meaning, example, what-now).
- [x] Family ring: `families` get an `order` around a circle by valence and arousal, so
      neighbours are close in feeling (threat, obstacle, rejection, social, loss, calm,
      connection, approach, mixed - adjust if a better circle exists); neighbours are
      the two adjacent in the ring. Body and need states form a tenth ring section
      "Telo a potreby" placed next to loss (owner wants tiredness pickable beside feelings,
      still stored in `bodyStates`).
- [x] `model.ts`: `childrenOf`, `similarOf`, `ringNeighbours`; tests: no cycles, every id
      resolves, depth <= 3, every concept reachable, every core concept reachable in kid mode.
- [x] `.specify/emotion-model.md`: the tree, similar, ring (WHAT and WHY).

## Finish
`npm run check`, `npm test`, `git diff --check`; push.

### Progress
- Tree: tops per family, parents only where a feeling has natural siblings (a parent
  never has a single child; tested). All 8 core concepts are tops, so kid mode needs no
  extra rule. Loss: sadness -> disappointment, grief, loneliness, hurt, dejection;
  dejection -> emptiness, helplessness, hopelessness, despair, worthlessness.
- New concepts (loss): `hurt`, `dejection` (en "Feeling down", sk "Skleslosť", texts say
  it is a feeling, not a diagnosis), `despair`, `worthlessness`; full en/sk texts and
  what-now advice; despair and worthlessness carry the crisis pointer like hopelessness.
  Aliases moved off sadness ("hurt", "down", "skleslosť", "zranený") and hopelessness
  ("despair", "zúfalstvo") to the new concepts.
- Decision: `vulnerability` stays in `mixed` (its texts and the `opening_up` blend are
  two-sided: "hurt or held"); the wounded side is `hurt`, which lists it as similar.
- Decision: the ring is a top-level `ring` list (every family id plus `body`) instead
  of an `order` on each family, because the body section is no family; one list is a
  single source and is validated as a permutation. Its name is `ring.body.name`
  ("Body and needs" / "Telo a potreby"). Order: threat, obstacle, rejection, social,
  loss, body, calm, connection, approach, mixed.
- `model.ts`: `parent`, `similar`, `ring`, `MAX_DEPTH`, `childrenOf`, `similarOf`,
  `ringNeighbours`, `conceptDepth`; `modelErrors` checks parent family/core, depth and
  cycles, 1-4 distinct resolvable similar, ring permutation.
- Checks: this slot had no node_modules; a temporary junction to the main checkout's
  node_modules ran them and was removed afterwards (no install).

## Done - 2026-12-16
Shipped: the emotion tree (parent, similar, family ring with the body section) in
`model.json`, its helpers and validation in `model.ts`, four new loss concepts with
en/sk texts and advice, `.specify/emotion-model.md` updated. Finish: `npm run check`
0 errors, `npm test` 245 passed, `git diff --check` clean. Skipped tests (for plan
17): none beyond the essential model tests. Left out: nothing.
