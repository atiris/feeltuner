# fd-02 - The fine level: extend the tree to the wheel's outer ring and beyond

Owner (2026-12-18, verbatim): "dospelí by sa mali vedieť preklikať až na jemné.. (máme strom
podobný tomuto: https://daylio.net/wp-content/uploads/2021/06/emotion_wheel-1024x1021.png -
ale ešte viac rozšírený, tak je ho treba využiť."

Spec: `.specify/emotion-model.md` (Levels and the drill-down, The eight basic feelings,
Coverage base: words and categories of the wheel are free, its artwork and arrangement are
not copied), `wellbeing.md` (Emotion vocabulary). After fd-01 the tree has eight roots and
derived levels; today many middle feelings have no children, so an adult stops early.

Depends on: fd-01-wheel-tree.md

Touches: `src/content/model.json`, `src/content/locales/{en,sk}.json`,
`src/domain/model.test.ts`, `.specify/emotion-model.md` and `wellbeing.md` (the count only)

### Step 1 - Fine concepts [opus]
- [ ] Coverage rule: every middle feeling that the wheel splits further (or that people
      split in everyday speech) gets 2-6 fine children, so a drill from any root reaches
      a fine word in two taps for at least 90 % of middle feelings; a middle feeling
      stays a leaf only when it has no natural finer words (say which in the Progress
      line). Target about 170-190 concepts in total; no parent above 12 children.
- [ ] Use the wheel's outer words where they fit our tree (e.g. under boredom:
      indifferent, apathetic -> already `apathy`, reuse; under stress: overwhelmed exists,
      add out_of_control; under pride: confident exists elsewhere -> link `similar`, do
      not duplicate); merge near-duplicates with existing ids (aliases instead of new
      ids). Additions beyond the wheel where our families go further (e.g. felt_heard ->
      understood, seen; gratitude -> touched, appreciative) - choose by what a Slovak
      speaker says.
- [ ] Each new concept: snake_case English id, family of its parent, valence, arousal,
      tags, `ambiguous` where both tones fit, parent, 1-4 `similar`, `contrast`, `toward`
      when negative, an `advice` entry (the model test requires one), crisis pointer on
      the weight of hopelessness only. Texts en + sk: label, gloss, example, contrast,
      3-6 aliases; Slovak native (a phrase like "cítim sa odstrčený" when no word fits).
      Fine concepts need no kid text (kids never see the fine level).
- [ ] Blends and the question graph: new concepts reach the graph through their parent;
      join a blend only where its meaning holds.
- [ ] Update the concept count in `emotion-model.md` (Concepts) and `wellbeing.md`.
- [ ] Checks: `npx vitest run src/domain src/content` (model, locales parity, markdown),
      `npm run check`, `git diff --check`.

### Step 2 - Verify against the owner's words
- [ ] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: in `#/new` unfold Smútok -> Skleslosť -> a fine
      word, Strach -> Obavy -> a fine word, Na pomedzí -> Prekvapenie -> a fine word; no
      layer pages more than once at 390 px; every label reads naturally in Slovak. Then
      en once. Screenshots to `.playwright-mcp/fd-02/`; a sonnet subagent lists any label
      cut or a level over 12 drops.

## Finish
`npm test`, affected e2e (`composer`, `composer-search`, `filter-search`), normal commit.
`## Done` names the final count and any owner sentence above left out, with the reason.
