# Emotion model

Language-neutral model in `src/content/model.json`; every text in the per-language
files. Entries store concept ids only, so history and charts never break when the
language changes.

## Concepts

About 45 concepts, each with: `id`, `family`, `valence` (-2..2), `arousal` (0..4),
appraisal tags (`control`: high/low, `certainty`: certain/uncertain, `focus`:
self/act/other/situation, `time`: past/now/future, `social`: alone/public/close),
`level` (`core` = kids and quick, `extended` = adult default, `deep`), and a color
derived from its family shifted by valence and arousal.

Families (from the owner's taxonomy, each with one hue band):

| id | name | valence / arousal | examples |
|---|---|---|---|
| threat | Threat and escape | neg / high | anxiety, fear, panic, worry |
| obstacle | Obstacle and confrontation | neg / high | irritation, frustration, anger, contempt |
| rejection | Rejection | neg / mid | disgust, aversion |
| loss | Loss and low energy | neg / low | disappointment, sadness, boredom, hopelessness, loneliness |
| social | Social self | neg-mixed / mid | embarrassment, shame, guilt, envy, jealousy |
| approach | Approach and activation | pos / mid-high | curiosity, anticipation, joy, amusement, enthusiasm, pride |
| calm | Calm and closeness | pos / low-mid | calm, relief, gratitude, affection, awe, hope, acceptance |
| connection | Being with others | both poles | felt loved, accepted, heard, safe / rejected, overlooked, misunderstood |
| mixed | Borderline and mixed | context | surprise, confusion, nostalgia, ambivalence |

Coverage cross-check (owner's pointer): the emotion overview image on
https://daylio.net/how-to-track-moods/ - use it only to spot missing concepts; never
copy its grouping, wording or artwork (Daylio EULA forbids reuse).

Body and need states (tired, hungry, overloaded, need to be heard) are a separate
small set that can accompany a feeling, so tiredness is not mistaken for sadness.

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

## Languages

One file per language (`src/content/locales/en.json`, `sk.json`) holds every UI
string, concept label, gloss, kid text, example, question text, blend meaning,
district text, what-now advice and the markdown help. Slovak is written natively, not
translated word by word; where meanings differ, the label is the nearest native word
and the gloss carries the nuance. A language switch is allowed at any time; a
one-time note says wording may feel slightly different while records stay identical.
A test enforces key parity and markdown validity.

### Way-out feelings (`toward`)

Every negative concept names one positive concept that is a realistic next step out
of it, not a jump to its opposite. The quick "How do you feel?" row always offers the
way-out feeling of the profile's latest negative main feeling, so logging also invites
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
