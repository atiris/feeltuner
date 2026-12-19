# Guidance: communication help, articles, the question game

The owner's request of 2026-12-17 (`.todo/.done/intake-design-20261217.md`). It extends
`ai-support.md` (scenarios) and `wellbeing.md` (the advice loop); the same rules bind it:
every text is reviewed content in the locale files or content files, a model only picks
ids, nothing leaves the device.

Why: a short advice line is often not enough. Communication is a frequent problem (with
a partner, kids, colleagues, in loneliness), and some life situations (frustration with
kids) need a text to study, not one step. The app already notices these moments from
the records; it should offer the right help at the right moment.

## Communication help

- Advice on how to talk with people, offered when the records show communication with
  someone matters now: partner and people records, loneliness, felt unheard, felt
  misunderstood, tension in a circle, a talk request.
- Examples of the advice (the owner's own, found helpful): do not talk flatly, topic
  after topic, but go deeper in one topic; do not answer yes / no when I do not want to
  end the talk; ask open questions. More of them, research-based (active listening,
  "I" statements, repair attempts, turning toward bids, ...), with dated sources in
  `.research/communication.md`; claims stay modest.
- They are support scenarios (`src/content/scenarios/<id>.json`, same schema, fixtures)
  and, where a step is not enough, an article the scenario points to.

## Articles ("blog")

- One markdown file per article and language: `src/content/articles/<code>/<lang>.md`.
  Adding an article or a language of it is adding a file (no code change), so others
  can contribute on GitHub. English fills a missing language; Slovak is written
  natively. Texts CC BY 4.0 like the rest of `src/content/`.
- Front matter: `code` (stable id, the folder name), `title`, `summary`, `tags`, and
  `activation`: concepts, families, districts, life areas, record kinds, scenario ids
  and keywords that make the article fitting. The front matter of all languages of one
  code must agree on `activation`; a test checks every file.
- A **library** page lists the articles of the active language (search, tags) and
  opens one; the page frame like every route.
- A scenario step, an advice text or another article references an article by code
  (`[[article:<code>]]` in the text, or `article` in the scenario file); it renders as a
  link to that article. Unknown codes fail the content test.
- Misty **offers** an article when its activation matches the current entry or recent
  history (e.g. frustration with the kids: "Chceš si o tom prečítať?"), at most one
  offer at a time, never nagging; ignoring it is fine and counted in the recommendation
  log like a scenario. The rule engine decides; the model may only choose among the
  listed codes.
- First articles: frustration with kids, communication (going deeper, open questions).

## Question game

- A new section with **conversation questions** in categories (e.g. getting to know
  each other, childhood, dreams, gratitude, family memories, the week, values; partner
  categories such as closeness, our relationship, intimacy).
- **Family game**: a random question for one household member (the profiles on the
  device or named people of the family group); **partner**: one shared question for the
  pair to talk through.
- Some categories are partner-only automatically (only in the partner mode, adults
  only, intimate ones only with "record sex"); others can be switched on or off in
  Fine-tuning. A child profile sees only categories marked for kids.
- Questions are content files per language like articles
  (`src/content/questions/<category>/<lang>.md`, one question per line under front
  matter with the category's id, audience and partner flag).
- Every partner question carries two levels (owner, 2026-12-19), set once for all
  languages: **spice** 0-3 (innocent: nothing erotic; playful: flirting, attraction;
  sensual: desire, touch, sensual memories; bold: explicit wishes and boundaries in sex)
  and **trust** 1-4 (easy: preferences, everyday; personal: feelings, memories; deep:
  fears, needs, the relationship itself; vulnerable: shame, hurts, things never said).
  Before a partner game two value tracks set how far it may go, "Most spicy" (default
  playful) and "Deepest trust" (default personal); the draw takes only questions at or
  under both. The couple's last limits are remembered on this device and prefill the
  next game; spice above innocent only for the adult profile; a child profile never
  shows partner questions. Fewer than 5 fitting questions are named under the tracks, and the
  game can still start. When the paired person marked as the partner sent their own
  limits, the game shows them in one line under the tracks ("Partner: playful,
  personal") and draws by the lower of the two, spice and trust each (owner,
  2026-12-19); the partner's limits can only come from their own device, because a
  device has one adult profile. Why: questions differ in how spicy they are and how much trust
  they need; a couple picks how far tonight's game goes.
- Why: talking is the most common need behind the partner and people records; a ready
  question lowers the step into a real conversation. Nothing is recorded by playing.
