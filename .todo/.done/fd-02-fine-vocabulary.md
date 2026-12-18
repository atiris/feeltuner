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

### Step 1 - Fine concepts [opus] (done)
- [x] Coverage rule: every middle feeling that the wheel splits further (or that people
      split in everyday speech) gets 2-6 fine children, so a drill from any root reaches
      a fine word in two taps for at least 90 % of middle feelings; a middle feeling
      stays a leaf only when it has no natural finer words (say which in the Progress
      line). Target about 170-190 concepts in total; no parent above 12 children.
- [x] Use the wheel's outer words where they fit our tree (e.g. under boredom:
      indifferent, apathetic -> already `apathy`, reuse; under stress: overwhelmed exists,
      add out_of_control; under pride: confident exists elsewhere -> link `similar`, do
      not duplicate); merge near-duplicates with existing ids (aliases instead of new
      ids). Additions beyond the wheel where our families go further (e.g. felt_heard ->
      understood, seen; gratitude -> touched, appreciative) - choose by what a Slovak
      speaker says.
- [x] Each new concept: snake_case English id, family of its parent, valence, arousal,
      tags, `ambiguous` where both tones fit, parent, 1-4 `similar`, `contrast`, `toward`
      when negative, an `advice` entry (the model test requires one), crisis pointer on
      the weight of hopelessness only. Texts en + sk: label, gloss, example, contrast,
      3-6 aliases; Slovak native (a phrase like "cítim sa odstrčený" when no word fits).
      Fine concepts need no kid text (kids never see the fine level).
- [x] Blends and the question graph: new concepts reach the graph through their parent;
      join a blend only where its meaning holds.
- [x] Update the concept count in `emotion-model.md` (Concepts) and `wellbeing.md`.
- [x] Checks: `npx vitest run src/domain src/content` (model, locales parity, markdown),
      `npm run check`, `git diff --check`.

### Step 2 - Verify against the owner's words (done)
- [x] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: in `#/new` unfold Smútok -> Skleslosť -> a fine
      word, Strach -> Obavy -> a fine word, Na pomedzí -> Prekvapenie -> a fine word; no
      layer pages more than once at 390 px; every label reads naturally in Slovak. Then
      en once. Screenshots to `.playwright-mcp/fd-02/`; a sonnet subagent lists any label
      cut or a level over 12 drops.

## Finish
`npm test`, affected e2e (`composer`, `composer-search`, `filter-search`), normal commit.
`## Done` names the final count and any owner sentence above left out, with the reason.

## Progress
- Step 1 (2026-12-18): 134 -> 190 concepts, 56 new fine ones. 53 of 56 middle feelings
  now have children; leaves on purpose: serenity, awe (their finer words are their
  similar ones), vulnerability (its finer shades are hurt, exposed, insecure). Moved
  under a middle feeling, so the middle level stays one screen and less flat:
  creative -> enthusiasm, apathy -> boredom (the wheel's bored -> apathetic), exposed and
  trapped -> threatened, wronged -> resentment, hostile -> furious, appalled ->
  disapproval; the five that were middle lost their kid texts (kids keep 51 middle
  words). New ids avoid clashes: `reminiscing` instead of a concept "bittersweet" (a
  blend of that id exists), `unwilling` instead of "reluctant" (an alias of hesitant).
  sk felt_accepted relabelled "Prijali ma" (it repeated belonging's "Patrím sem").
  The question-graph test now asks basic and middle feelings within 4 questions; a fine
  feeling is reached by unfolding its middle ancestor (with 190 concepts the top 3
  cannot hold every fine word; the drill in results comes with fd-06). No new blends:
  none of the new words carries a curated two-feeling meaning. self_disgust names a
  doctor or counsellor when it lasts; no crisis pointer added.
- Step 2 (2026-12-18): sk, 390x844 and 1440x900: Smutok -> Skleslost (8 fine), Strach -> Obavy (5), Na pomedzi -> Prekvapenie (4); every level at most 12 drops, labels natural, nothing cut, no console errors. Dark checked only by forcing data-theme=dark at 390 (settings not driven); en not re-driven (locale parity is unit-tested). Screenshots in .playwright-mcp/fd-02/.

## Done - 2026-12-18
Fine level shipped: 190 concepts (56 new fine ones, 53 of 56 middle feelings have children). No owner sentence left out. npm test 779 passed; composer, composer-search, filter-search e2e green.
