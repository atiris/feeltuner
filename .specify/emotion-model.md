# Emotion model

Language-neutral model in `src/content/model.json`; every text in the per-language
files. Entries store concept ids only, so history and charts never break when the
language changes.

## Concepts

About 190 concepts, each with: `id`, `family`, `valence` (-2..2), `arousal` (0..4),
appraisal tags (`control`: high/low, `certainty`: certain/uncertain, `focus`:
self/act/other/situation, `time`: past/now/future, `social`: alone/public/close),
its place in the tree (`parent`; the level follows from it, see Levels), and a color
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
carries an `ambiguous` mark beside its `valence`; the tone filter has two options, a
pleasant and an unpleasant face (Príjemné / Nepríjemné, en Pleasant / Unpleasant), and
an ambiguous concept fits both (owner, 2026-12-18: "nejednoznačné sa prikláňajú na obe
strany"). Why: "prekvapenie môže byť zaradené aj medzi
príjemné pocity aj nepríjemné" - a filter that hides it under one tone hides it from
half of the people looking for it. There is no "ambiguous" family; `mixed` stays a
family of hues, and not every ambiguous concept is in it.

**Filter dimensions** (owner, 2026-12-18): every feeling answers each filter group from
its own data - tone from valence (and `ambiguous`), calm / tense from arousal (the middle
is neither), about me / someone / the situation from `focus`, past / present / future
from `time`, alone / with someone from `social`. A fear for another person is its own
feeling, "Strach o blízkych" (en "Worried for someone"), about someone and with
someone, so the filter finds it where people look for it ("Ak mám strach o iných?").

Body and need states (tired, hungry, overloaded, need to be heard) are a separate
small set that can accompany a feeling, so tiredness is not mistaken for sadness.

## Tree, similar feelings and the family ring

Why: a person rarely knows the precise word first. The composer starts broad and
unfolds finer feelings in layers (sadness -> feeling down -> emptiness), and offers
close feelings for a quick correction when the first pick is almost right.

- **Tree.** One tree of feelings with eight roots, the basic feelings (Levels
  below); every other concept names a `parent`. A middle feeling may sit under a
  basic feeling of another family (stress under out of sorts, shame under sadness); below
  the middle level a parent is in the same family. At most four levels (basic ->
  middle -> fine -> finest), never a cycle, every concept reachable by unfolding. A
  parent has at least two children and at most twelve (one screen at 390 px); a
  feeling without natural siblings stays at the level above rather than hang alone.
  Example: sadness -> disappointment, grief, loneliness, hurt, feeling down; feeling
  down -> emptiness, helplessness, hopelessness, despair, worthlessness.
- **Levels and the drill-down** (owner, 2026-12-18: "základné sú dobré len pre deti
  (aj tie by mali mať základné a stredné, ale dospelí by sa mali vedieť preklikať až
  na jemné"). The level is the depth in the tree: **basic** (the roots), **middle**
  (their children), **fine** (everything deeper). Wherever a feeling is picked, a tap
  on a feeling shows its children, and so on down to the finest level; a second tap
  on the same feeling, at any level, pours it (records it). Adults reach every level;
  a child sees the basic and middle levels only, so a middle feeling is a leaf for
  a child. Why: people know the rough word first and the precise one only when they
  see it; a person in a hurry records the basic feeling with two taps. Every middle
  feeling has a kid text (`kidLabel` where the adult word is too hard). The fine
  level follows the outer ring of the feelings wheel (Coverage base), extended where
  our families go further, written natively in Slovak.
- **Growth** (owner, 2026-12-18). The simple vocabulary grows with the person. With the
  simple vocabulary (switch `simpleVocab`, on in simple mode) a feeling whose finer
  words the level hides carries a quiet chip "Finer" / "Jemnejšie" next to it in the
  drill-down; a tap shows its children this time. Only a finer feeling the person
  actually records counts, as one request for the feeling above it (owner,
  2026-12-18: what matters is picking a finer feeling, not just looking at them).
  The third request on a feeling grows it together with its siblings: from then
  on they open their children without the chip. When the requests reach 30 % of the
  feelings the profile recorded since the simple vocabulary went on (at least 10 of them), every
  level grows, and Misty says so once ("Your vocabulary has grown." / "Tvoj slovník
  narástol."). The level stays the depth limit for everything else; growth never opens
  an adult feature. Switching to complex emotions clears nothing, and going back to
  simple keeps what has grown. Why: the person asks for precise words where they need
  them, and the app learns where to offer them without a setting.
- **The eight basic feelings**: joy, calm, in between, out of sorts / sadness, fear,
  anger, disgust (sk Radosť, Pokoj, Na pomedzí, Nepohoda / Smútok, Strach, Hnev,
  Znechutenie). They cover every core of the feelings wheel (happy, sad, disgusted,
  angry, fearful, bad, surprised) plus calm. Owner (2026-12-18): "Pocit "Problém" a
  "Prekvapenie" nemám v základnej ponuke, koleso ich ukazuje, nemali by tam byť? /
  aspoň v dospeláckom režime?" and "ak je pre "Problém" lepší názov tak ho určite
  použi ... Na pomedzí môže zostať ak lepšie vyjadruje skupinu kde je aj prekvapenie
  ale pre dieťa je to veľmi abstraktné asi by tam bolo lepšie mať to prekvapenie".
  - The wheel's "Bad" is the new concept `out_of_sorts` (family `loss`, the hue of the
    low feelings): sk **Nepohoda**, en **Out of sorts**, kid sk "Mrzuto", en "Blah";
    aliases "problém", "zle", "nie som vo svojej koži", "bad". Under it: tired of it,
    bored, stressed, under pressure. Why the name: "byť v nepohode" is what Slovaks
    say about a day that is not right without a clear cause, and it covers tired,
    bored and rushed alike; "Problém" names a situation, not a feeling, and "Bad" /
    "Zle" read as guilt or illness.
  - The wheel's "Surprised" sits in our `mixed` family. For adults the root is the new
    concept `in_between` (sk **Na pomedzí**, en **In between**, `ambiguous`): surprise,
    confusion, nostalgia, ambivalence and vulnerability are its middle feelings. Why:
    the group holds more than surprise, and "na pomedzí" says what they share. For a
    child the root is **surprise** itself (`in_between` names `kidBasic: surprise`),
    and its children (startled, amazed, shocked) are the child's middle level. Why:
    "na pomedzí" is too abstract for a child, surprise is one of the first feelings
    children name.
  - Calm is its own root because our pleasant vocabulary is wider than the wheel's and
    calm is the most common way-out feeling (`toward`); under joy it would leave joy
    with twenty children.
  - The middle level maps the families onto the roots: joy <- approach and the warm
    side of connection (felt loved, accepted); calm <- calm and the safe side of
    connection (felt heard, felt safe); in between <- mixed; out of sorts <- boredom,
    tired of it, stress; sadness <- loss, shame, guilt, felt rejected, longing,
    disillusioned; fear <- threat; anger <- obstacle, envy, jealousy; disgust <-
    rejection. Every concept keeps its family and hue; only the tree changed. Kids get
    eight roots too (surprise for in between): tired or bored is what a child most
    often means by "bad", and one tree keeps a child's words valid as they grow up.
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
  mistaken for; its states stay body states, not feelings. The ring orders the
  families in filters, the catalogue and stats; the pickers start with the eight
  basic feelings instead (Levels), and the composer adds "Body and needs" as a ninth
  drop beside them.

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
picker shows the person's most used areas first. The simple vocabulary uses `self`, `family`,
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
of it, not a jump to its opposite. Home shows the basic feelings only
(`home-and-records.md`), so the composer (`#/new`) offers it: its feeling picker
always shows the way-out feeling of the profile's latest negative main feeling in
its first layer, so logging also invites
noticing the first step toward feeling better. A child profile sees the basic and
middle levels only, so when the way-out feeling is fine it offers its middle ancestor.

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
