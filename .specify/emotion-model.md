# Emotion model

Language-neutral model in `src/content/model.json`; every text in the per-language
files. Entries store concept ids only, so history and charts never break when the
language changes.

## Concepts

About 130 concepts, each with: `id`, `family`, `valence` (-2..2), `arousal` (0..4),
appraisal tags (`control`: high/low, `certainty`: certain/uncertain, `focus`:
self/act/other/situation, `time`: past/now/future, `social`: alone/public/close),
`level` (`core` = kids and quick, `extended` = adult default, `deep`), and a color
derived from its family shifted by valence and arousal.

Families (from the owner's taxonomy, each with one hue band):

| id | name | valence / arousal | examples |
|---|---|---|---|
| threat | Threat and escape | neg / high | anxiety, fear, panic, worry, dread, overwhelmed |
| obstacle | Obstacle and confrontation | neg / high | irritation, frustration, anger, contempt, indignant, impatience |
| rejection | Rejection | neg / mid | disgust, aversion, disapproval, distrust |
| loss | Loss and low energy | neg / low | sadness, hurt, feeling down, emptiness, despair, regret, numb |
| social | Social self | neg-mixed / mid | embarrassment, shame, guilt, remorse, envy, jealousy |
| approach | Approach and activation | pos / mid-high | curiosity, anticipation, joy, enthusiasm, pride, courage, flow |
| calm | Calm and closeness | pos / low-mid | calm, serenity, relief, gratitude, compassion, hope, self-compassion |
| connection | Being with others | both poles | felt loved, close, belonging, heard, safe / longing, rejected, left out, distant |
| mixed | Borderline and mixed | context | surprise, shock, confusion, nostalgia, ambivalence, torn |

Coverage base (owner, 2026-12-16): the words and categories of the common feelings
wheel (e.g. the emotion-wheel image on https://daylio.net/how-to-track-moods/) may be
used as a base for our vocabulary; its artwork and exact arrangement are not copied.
Target size and additions: `wellbeing.md` (Emotion vocabulary).

**Ambiguous tone** (owner, 2026-12-18): a feeling can be pleasant and unpleasant at once
or by turns (surprise, nostalgia, ambivalence), whatever its family. Such a concept
carries an `ambiguous` mark beside its `valence`; the tone filter has three options,
Príjemné / Nejednoznačné / Nepríjemné (en Pleasant / Ambiguous / Unpleasant), and an
ambiguous concept fits all three. Why: "prekvapenie môže byť zaradené aj medzi
príjemné pocity aj nepríjemné" - a filter that hides it under one tone hides it from
half of the people looking for it. There is no "ambiguous" family; `mixed` stays a
family of hues, and not every ambiguous concept is in it.

Body and need states (tired, hungry, overloaded, need to be heard) are a separate
small set that can accompany a feeling, so tiredness is not mistaken for sadness.

## Tree, similar feelings and the family ring

Why: a person rarely knows the precise word first. The composer starts broad and
unfolds finer feelings in layers (sadness -> feeling down -> emptiness), and offers
close feelings for a quick correction when the first pick is almost right.

- **Tree.** Every concept either is a top feeling of its family or names a `parent`
  in the same family. At most three levels below the family (top -> finer ->
  finest), never a cycle, every concept reachable by unfolding. A parent has at
  least two children; a feeling without natural siblings stays a top feeling rather
  than hang alone under another. Kid mode shows only `core` concepts, so every core
  concept is a top feeling (or has a core parent). Example, loss: sadness ->
  disappointment, grief, loneliness, hurt, feeling down; feeling down -> emptiness,
  helplessness, hopelessness, despair, worthlessness.
- **Feeling down** ("skleslosť") is a feeling, not a diagnosis; its texts say so and
  its what-now points to a doctor or counselor only when it lasts. Despair and
  worthlessness carry the same crisis pointer as hopelessness.
- **Vulnerability** stays in the mixed family: it is open in both directions (could
  be hurt or held), and the wounded side is `hurt`, which names it as similar.
- **Similar** (1-4 per concept, any family): feelings a person might confuse it with
  (emptiness ~ loneliness, feeling down; anger ~ frustration, hurt). It feeds the
  quick correction; `contrast` stays the one neighbour the contrast text explains.
- **Family ring.** The families sit around a circle ordered by valence and arousal so
  neighbours feel close: threat, obstacle, rejection, social, loss, body and needs,
  calm, connection, approach, mixed, and back to threat (surprise borders fear). A
  section's neighbours are the two beside it. "Body and needs" is a tenth section
  beside loss, so tiredness is pickable next to the low feelings it is often
  mistaken for; its states stay body states, not feelings.

## Life areas (where it comes from)

Every entry can carry one or more life areas, picked by one tap, so the person
and the people close to them can tell what a feeling is connected to: `self`
(inner, no outside cause), `partner`, `kids`, `family` (parents, siblings,
relatives), `work` (or school), `friends`, `health` (body, sleep, illness),
`money`, `home` (household, chores, living), `leisure` (hobbies, rest, sport),
`world` (news, society, events far away), `loss` (grief, endings). Behind "more":
`pets`, `travel` (commute, trips), `community` (neighbours, school of the kids,
clubs), `faith` (spirituality, meaning), `past` (memories), `future` (plans,
uncertainty). Always available: `unknown` ("I don't know where it comes from" - a
valid, useful answer, never nagged about) and `other` with a short free text. The
picker shows the person's most used areas first. Kid mode uses `self`, `family`,
`school`, `friends`, `play`, `body`, `unknown`. Frequent `other` texts are a signal
for new areas in later review rounds; on the device a text used 3+ times becomes the
person's own chip in the picker and its own row in the patterns (still stored as
`other` + text, never shared or sent to a model). Round 3 added no global area: there
is no telemetry, and the common asks already have one (commute = `travel`).
Free text tags stay for
detail ("boss", "deadline"). Why: work and family cause many strong feelings, and
knowing the source changes what helps; a partner who sees "it is about work"
knows it is not about them. Stats show feelings per area over time, what-now
picks steps by area (work: recovery after work, boundary; partner: talk; self:
self-care; the first step names the entry's first area), and a shared snapshot carries the area at level `feeling` and above.

### Context in the composer

Why: the same feeling means something else with a partner than at work, in the garden
than on the tram. Once a feeling is poured, four context drops join the ring: "with
whom or what" (the life areas, default `self`; the top choices are self, partner,
work, family, friends, pets and the new area `nature`, the rest behind "more"),
"where" (`place`), "body" (the body figure as an overlay) and "note" (one line).
`place` is one of home, outside, school, work, community, on the way, other; it is
**private**: never in a shared snapshot, never sent to a model, never in the
aggregate. Chosen context shows as small chips under Misty. Everything is optional.

## Question graph

A directed graph of questions in `model.json`; answers are `yes`, `no`, `maybe`,
`dont_know` (`dont_know` shows an explanation with contrasting examples, then asks
again or offers the candidates side by side). Root order follows the owner's decision
map: 1) pleasant / unpleasant / maybe; 2) energy; 3) approach vs avoid vs loss vs social;
4) control, certainty, focus, time as tie-breakers. Each answer re-weights all
candidates (not a hard tree), so a "maybe" never dead-ends. At most 3-4 questions
for adults, 2-3 picture questions for kids. Five universal questions are in help.

## Blends (crossroads)

Curated pairs with a name and meaning (joy + fear = stage fright / nervous
anticipation; gratitude + sadness = farewell; anger + helplessness = injustice;
pride + worry = new challenge; ...). An uncurated pair is shown as both feelings
held at once, never an invented third emotion.

## Districts (my city)

5-7 districts as long-term zones, e.g. storm quarter (neg, high), lowlands (neg, low),
mirror street (social self), bright square (pos, high), harbor (calm and closeness),
crossroads (mixed). The current district is the weighted center of the last 7 days
(exponential decay, intensity-weighted). A move is recorded when the district stays
changed for 2+ days. District neighbors define realistic next steps (from lowlands
via acceptance to the harbor, never straight to the bright square).
Worse steps (`towardWorse`): harbor -> crossroads, bright square -> crossroads, crossroads ->
storm quarter or lowlands, mirror street -> lowlands; storm quarter and lowlands have none (a
long stay of 14+ days there is the signal); a move along one this week, or the weighted centre
a third of the way toward one, is a drift that offers prevention scenarios.

## Languages

One file per language (`src/content/locales/<code>.json`, registered in `locales/index.ts` with its endonym; a new language is a JSON plus one line) holds every UI
string, concept label, gloss, kid text, example, question text, blend meaning,
district text, what-now advice and the markdown help. Slovak is written natively, not
translated word by word; where meanings differ, the label is the nearest native word
and the gloss carries the nuance. A language switch is allowed at any time; a
one-time note says wording may feel slightly different while records stay identical.
Only the active catalog is fetched (never precached; the service worker keeps it after first use), English fills a missing key. The settings language row opens a picker sheet: automatic by the browser first, the browser's languages next, then by endonym, with a filter above 8 languages. A test enforces key parity and markdown validity.

### Way-out feelings (`toward`)

Every negative concept names one positive concept that is a realistic next step out
of it, not a jump to its opposite. Home keeps its five basic drops
(`home-and-records.md`), so the composer (`#/new`) offers it: its feeling picker
always shows the way-out feeling of the profile's latest negative main feeling in
its first layer, so logging also invites
noticing the first step toward feeling better. A child profile sees only core
concepts, so when the way-out feeling is not core it offers `calm`.

| from | toward | from | toward |
|---|---|---|---|
| worry | relief | anxiety | calm |
| fear | felt_safe | panic | calm |
| stress | relief | irritation | calm |
| frustration | relief | anger | calm |
| resentment | acceptance | contempt | acceptance |
| disgust | relief | aversion | calm |
| disapproval | acceptance | disappointment | hope |
| sadness | hope | grief | acceptance |
| boredom | curiosity | loneliness | felt_heard |
| emptiness | hope | helplessness | confidence |
| hopelessness | hope | embarrassment | felt_accepted |
| shame | felt_accepted | guilt | acceptance |
| envy | contentment | jealousy | felt_loved |
| inadequacy | confidence | felt_rejected | felt_accepted |
| felt_overlooked | felt_heard | felt_misunderstood | felt_heard |
| betrayed | felt_safe | confusion | calm |
| hurt | felt_heard | dejection | hope |
| despair | hope | worthlessness | acceptance |
