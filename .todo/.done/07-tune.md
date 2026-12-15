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
- [x] Opening Tune pours one pool per family onto the field; each answer flows pools:
      unlikely ones shrink and drain to the edge, likely ones grow and split into
      concept drops carrying their labels.
- [x] Answer controls as liquid chips in the thumb zone (yes, no, maybe, don't know,
      back); the question text above. Don't know: two or three drops side by side with
      `gloss`, `example`, `contrast`.
- [x] Result: up to 3 concept drops; tap selects; drag one onto another merges them
      into a blend (curated name and meaning, or "both at once"); pinch or vertical
      drag on a selected drop sets intensity 1-5 by its size; optional body/need chips.
- [x] Save: optional event tag and note in a bottom sheet, then the result drop spills
      into the dock drop (swirl) and the entry is stored (`entries` store, schema per
      08's needs: id, profileId, time, feelings[{conceptId, intensity}], blendId,
      bodyStates, tag, note, shareLevel 'private'); then what-now teaser card.
- [x] e2e: a full path in EN and SK on mobile.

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
- Step 2 done (Tune.svelte, tune-math.ts, entry.ts, data/entries.ts, e2e/tune.spec.ts, en+sk keys). Decisions: first result
  drop is preselected; strength = drag a chosen drop vertically, pinch, or the slider (also the
  keyboard path); the Blend/Separate chips are the accessible path to the drag-merge; `Mood` moved
  to `data/entries.ts`; saved entry teaser shows the concept's `advice.*.tells` text until plan 10.
  `profileId` is `'default'` until plan 12. Not yet verified in a real browser (see step 3).

### Step 3 - Real-user verification
- [x] Run the full Finish below (done: e2e 14/14, check, test; MCP at 390x844 - don't know + SK, drag-merge
      blend + save, kids via stored setting; 1440x900 result view; console clean, no network calls. Fixed:
      page overflowed 844 px in the result phase and Save was hidden under body chips - field min-height
      9rem, panel max 40dvh, Save moved next to Back): `npm run e2e` (all specs), then Playwright MCP at 390x844 and
      1440x900: three paths (one with don't know, one with a drag-merge blend, one kids via the
      stored `kids` setting), read console and network, fix what is found (watch: label overlap
      on three drops, panel height on 390x844 vs the dock drop, drain animation, blend label).
- [x] Sonnet subagent judges screenshots of each stage in text ("liquid, not buttons?").

- Step 3 done. Judge (Sonnet, text): drops and the blend merge read as liquid; the result panel,
  compare cards and sheet read as form/cards (native scrollbars in the panel, clipped second card,
  empty saved view), desktop drops looked squashed to ellipses, everything dark. Not fixed here:
  it matches the owner's brighter/livelier request, queued in BACKLOG (P1). Also fixed on owner
  request: the dock drop stays clear of the scrollbar (clientWidth + ResizeObserver).

## Done - 2026-12-15

Shipped: question engine, liquid Tune view with blend/strength/save, EN+SK e2e, real-user pass at 390x844 and 1440x900 (result panel now fits the mobile viewport, Save next to Back), dock drop clear of the scrollbar.
Left out (BACKLOG P1): brighter/livelier palette, smaller dock drop, quick-add drops on Home, random drop sizes, card-like compare/sheet/saved views, desktop drop aspect.
