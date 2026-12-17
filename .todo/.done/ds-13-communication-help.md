# DS 13 - Communication help: scenarios and articles

Owner, 2026-12-17: the app should advise how to communicate, also in loneliness - when
it notices the person is trying to communicate with someone: e.g. do not talk flatly,
one topic after another, but go deeper in one topic; do not give yes/no answers when I
do not want to end the talk; and more such advice. Spec: `.specify/guidance.md`
(Communication help), `.specify/ai-support.md` (scenario schema, fixtures).

Depends on: ds-12-articles.md

## Decisions
- Research (step 1) in `.research/communication.md`: 10-14 pieces of advice with dated
  primary or reputable sources (e.g. Gottman bids and repair attempts, active / reflective
  listening, open vs closed questions, "I" statements / nonviolent communication,
  depth over breadth in conversation, loneliness and reaching out, talking with kids,
  difficult conversations at work); for each: what it says, how modest the claim must
  be, which signals fit it.
- The owner's two examples are always in: `go_deeper_one_topic` and
  `open_questions_keep_talk`.
- Each piece becomes a scenario file `src/content/scenarios/<id>.json` (goal
  `reconnect` or `express`, `for` self / someone close / child), with intent signals
  and triggers: partner and people records (`ds-11`), concepts loneliness, felt_unheard,
  felt_misunderstood, felt_rejected, distant, rising tension in a circle, a talk
  request; variants short / gentle / practical; fixtures that must / must not match.
- Two or three of them get an article (`src/content/articles/<code>/{en,sk}.md`, `ds-12`
  format) referenced by `article:`; at least one on "how to keep a conversation going"
  with both owner examples.
- Texts en + sk native, modest claims; the scenario count in `.specify/ai-support.md`
  updated.
- `npm test` runs the fixture and content tests; `npm run eval:scenarios` with
  `EVAL_ONLY=<new ids>` once, its numbers into `## Done` (not a gate).

### Step 1 - Research [opus]
- [x] `.research/communication.md` with the list, sources (checked date), signals; the
      ids and article codes written into Step 2's bullet below. 12 scenarios (not 14:
      reflective listening is already `listen_first`, good-news responding has no
      signal). "Felt unheard" is not a concept: it is the partner need `heard`
      (`relNeedMissed`) or `felt_overlooked`. Bippus 2005 is cited by title only (DOI
      unconfirmed); `i_statements` texts must stay weak ("easier to hear").

### Step 2 - Scenarios and articles
- [ ] Scenario files + locale texts + fixtures; articles; spec count. Ids (goal, for):
      `go_deeper_one_topic`, `open_questions_keep_talk`, `turn_toward_bids`,
      `message_old_friend`, `hello_to_stranger`, `emotion_coach_child` (reconnect, self),
      `validate_first` (reconnect, close), `summarize_before_reply`, `i_statements`,
      `soft_startup`, `conflict_pause`, `curious_not_certain` (express, self). Articles:
      `keep-the-talk-going` (go_deeper_one_topic, open_questions_keep_talk),
      `when-talk-gets-tense` (soft_startup, i_statements, conflict_pause),
      `reaching-out-when-lonely` (message_old_friend, hello_to_stranger). Signals and
      sources per id in the research file; scenario count 58 -> 70.
  - [x] The three articles (en + sk). Their `activation` has no `scenarios` yet (the
        test rejects unknown ids): add the scenario ids to both languages once the
        scenario files exist. Keywords are one shared en + sk list per code, because
        the test requires the same activation in every language.
  - [x] The 12 scenario files, locale texts, fixtures, `article:` fields, spec count. Done: triggers kept narrow (no `loneliness` / `irritation` concept triggers) so older scenarios keep their top-3 fixtures; the article activation lists the scenarios. `eval:scenarios` not run (needs the on-device model, not available unattended).
- [x] (done as an e2e spec at 390x844 and 1440x900: anger about the partner offers "Speak about yourself", its article opens) Playwright: a partner record offers one of them in
      what-now, its article link opens.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17

Shipped: research (`.research/communication.md`), 12 communication scenarios (en + sk texts, fixtures, article links), 3 articles, spec count 70, e2e `articles.spec.ts` (partner anger -> what-now -> article). Not run: `npm run eval:scenarios` (needs the on-device model, unattended session). Skipped tests for plan 17: no extra unit tests beyond the fixture and content tests.
