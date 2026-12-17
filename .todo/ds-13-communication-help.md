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
- [ ] `.research/communication.md` with the list, sources (checked date), signals; the
      ids and article codes written into Step 2's bullet below.

### Step 2 - Scenarios and articles
- [ ] Scenario files + locale texts + fixtures; articles; spec count.
- [ ] Playwright MCP 390x844: a partner record with "felt unheard" offers one of them in
      what-now, its article link opens.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
