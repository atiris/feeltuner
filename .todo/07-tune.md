# 07 Tune - progressive questions made of liquid

Depends on: 06-drop-dock-menu.md, 04-content-sk-help.md
Read: `.specify/emotion-model.md` (Question graph, Blends),
`.specify/product.md` (Core experience 2).

## Goal
The heart of the app: answering a few questions visibly narrows a vague feeling down to
named feelings, with blending and intensity, then saving.

### Step 1 - Question engine (domain)
- [x] `src/domain/tune.ts`: state = candidate weights over concepts; `answer(q, a)`
      re-weights per the graph; `nextQuestion()` picks the question with the highest
      expected split among the top candidates; stops when the top 1-3 candidates hold
      70% of the weight or after 4 questions (3 for kids, core level only); `back()`
      restores the previous state; `dont_know` returns an explanation id and the 2-3
      candidates to compare.
- [x] Unit tests: deterministic paths for 10 typical cases (e.g. anxiety before a talk,
      frustration with a stuck task, gratitude, shame vs guilt), back/undo, kids path.

### Step 2 - Tune view
- [ ] Opening Tune pours one pool per family onto the field; each answer flows pools:
      unlikely ones shrink and drain to the edge, likely ones grow and split into
      concept drops carrying their labels.
- [ ] Answer controls as liquid chips in the thumb zone (yes, no, maybe, don't know,
      back); the question text above. Don't know: two or three drops side by side with
      `gloss`, `example`, `contrast`.
- [ ] Result: up to 3 concept drops; tap selects; drag one onto another merges them
      into a blend (curated name and meaning, or "both at once"); pinch or vertical
      drag on a selected drop sets intensity 1-5 by its size; optional body/need chips.
- [ ] Save: optional event tag and note in a bottom sheet, then the result drop spills
      into the dock drop (swirl) and the entry is stored (`entries` store, schema per
      08's needs: id, profileId, time, feelings[{conceptId, intensity}], blendId,
      bodyStates, tag, note, shareLevel 'private'); then what-now teaser card.
- [ ] e2e: a full path in EN and SK on mobile.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844 as a real user:
three different paths incl. don't know and a blend; screenshots of each stage judged
by a Sonnet subagent ("does it feel like liquid, not buttons?").

## Progress
- Step 1 done. Decisions: the next question is the unasked one of stage >= the last stage
  with the best split of the 16 leading candidates (4p(1-p), weight only a 5% tie-break),
  not only the `next` list - with four answers a fixed order missed small families
  (`Question.next` is now unused by the engine). A perfect-oracle sweep hits 40/55
  concepts in the top 3; close neighbours (shame/guilt) are told apart by the don't-know
  comparison, tests assert family-level narrowing for them.
