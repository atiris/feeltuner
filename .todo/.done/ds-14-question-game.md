# DS 14 - Question game: conversation questions for the family and the pair

Owner, 2026-12-17: communication is a common problem, so a list of conversation questions
in categories; in a "family game" or with the partner show a random question to a member
of the household, or a shared question to talk through with the partner; a new section;
some categories automatically partner ones, some switchable in Fine-tuning. Spec:
`.specify/guidance.md` (Question game).

Depends on: ds-13-communication-help.md

## Decisions
- Files `src/content/questions/<category>/<lang>.md`: front matter `category`, `title`,
  `audience` (`all` | `adult` | `kid`), `partner` (true = partner mode only), `intimate`
  (true = only with "record sex"), `default` (on/off in Fine-tuning); body one question
  per line. Same loader pattern as articles (`ds-12`); a content test checks parity of
  the category set across languages (counts may differ) and the flags.
- Categories (en + sk native, 15-25 questions each, our own wording): getting to know,
  childhood, dreams and plans, gratitude, family memories, our week, values, fun and
  silly; kids: animals and play, school day; partner: us two, closeness, the future
  together; intimate: one category.
- Route `#/talk` ("Rozhovory" / "Conversations"), page frame, menu under "close people"
  and a card in what-now when a communication scenario was offered. Two modes:
  **family game** - pick players (the device's profiles of the household and named
  people of the family group, `ds-11`), each turn a random question to the next player
  from the enabled categories, no repeat until the pool is used; **partner** - adults
  only, one shared question from partner categories (+ intimate with "record sex").
- Fine-tuning: a list of non-partner categories with switches (defaults from the
  files); partner categories are not listed - they come with the partner mode.
- Nothing is recorded by playing; the last-asked question ids per profile are kept only
  to avoid repeats.
- Pure `nextQuestion(pool, history, rng)` with a unit test; e2e: family game with two
  players shows a question per turn; partner mode shows a shared question.

### Step 1 - Content, domain, page, settings
- [x] Loader, parser, content test, `nextQuestion`, and 4 of the 14 categories (getting-to-know, family-memories, animals-and-play, us-two; 15 questions each, en + sk).
- [x] The remaining categories: childhood, dreams-and-plans, gratitude, our-week, values, fun-and-silly, school-day, closeness, future-together (partner), one intimate (`intimate: true`).
- [x] `#/talk` page, menu item, Fine-tuning switches, e2e.
- [x] 390x844 and 1440x900 checked with Playwright screenshots (the MCP browser stalled on the preview server).

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: ten more categories (en + sk, 15 each), `#/talk` (family game and partner mode), menu item under close people, what-now link after a communication scenario, Fine-tuning switches (`Profile.questions`, kept in backup), unit + e2e tests.
Decisions: asked-question history is in memory per profile for the visit (nothing stored); named family people play with the all-audience categories, child profiles also get kid ones; kid mode draws only kid categories; the intimate category is partner-only and needs "record sex".
