# Home, Misty in the middle, record types

The owner's redesign of 2026-12-16. Where `product.md` or `liquid-interaction.md` still
describe Misty docked in a corner, handedness by dragging, or the composer's arcs toward
the centre, this file wins; the plans that implement it rewrite those passages.

Why: the corner dock and the side-dependent arcs made the screen lopsided, crowded a
corner on desktop and drifted away from the owner's original idea; logging was only
"feelings", while body, partner and family life need their own kind of record.

## Home

- Misty rests **horizontally centred at the bottom** (above the safe area). There is no
  left/right placement and no handedness; dragging him only wobbles him back. The
  first run lets him gather from drops in the feelings' colours in the middle, ask in which
  language to talk (changeable in a sheet) and, on Continue, settle at the bottom (no
  "drag me to a corner" step).
- Home is for **logging a feeling at once** (owner, 2026-12-16): the question "Ako sa
  cítiš?" is home's place in the page header (Page frame below); the page starts with
  the five basic feeling drops (joy, sadness, fear, anger, disgust; later the profile's
  usual ones) in a 3 + 2 cluster, 76 px with 14 px labels, each logged with one tap,
  and "Iný pocit alebo záznam" opening the composer, centred horizontally on every
  width; the desired direction is a small line under them. My city is not on home: it
  lives in the journal (Mesto tab) and Menu > my overview. Why: home is the fastest
  path to an entry; the city is a place to visit, not a header.
- The drops are alive, very gently, each family its own way: joy hops (squash, 9 px,
  about every 5 s), sadness spills (a 7 s widen and sink), disgust shudders (a short
  5 degree shake about every 8 s), anger broods (a 4.6 s darkening and press), fear
  glances (its highlight looks left and right over 6 s); the rest breathe quietly.
  Starts are staggered so they never sync. Off with reduced motion and on the static
  tier.
- Until Misty is first tapped, a thin ring leaves his rim and only grows outward
  (to 1.45 times, every 3.2 s, fading); nothing is drawn under or inside him.
- Light, always visible access to **help** (`?`), the **filter** and the **search** of
  feelings: glass beads in one row with Misty, two left of him (search, filter), two
  right (help, menu), on every route but the lab. The row spreads with the width: its
  phone spacing at 390 px, linearly to 1.8 times at 900 px and wider. From another
  route search and filter go home with their sheet open. Search and filter never open the composer and never cover
  the top: each bead toggles (pressed while open) a floating glass sheet docked right
  above the bead row, and the drops above it react so the feelings stay visible. The
  filter sheet holds the chips (they combine with AND) and a count line with a clear
  action; home shows twelve everyday feelings (nine for a child) and those that do not
  fit fade and shrink live. The search sheet is one glass pill field that rides above
  the on-screen keyboard; the feelings it finds appear above as drops with their
  family name under the label. A tapped matching drop opens the composer with it
  marked. The sheet closes with its bead, Escape or a tap outside. The composer keeps
  its own search panel (questions and filter). The menu is a glass drop at the right
  end of the row (Menu below).
- The children's drops, talk requests and help calls stay on home, compact, above the drops.

## Page frame

Every route but the lab has the same frame (owner, 2026-12-17): one header fixed at
the top, Misty's bead row at the bottom, the content scrolling between them. The
header holds, at the left, a glass bead - on home the wave of the app's logo (a link
home), elsewhere the way back - and one line `<context> – <place>` in the display font
(Bricolage Grotesque, bundled) at the title size. The context is FeelTuner (a profile's
own pages may name the profile); the place is home's question or the route's title.
Nothing else sits in the header, and its band is clear, not darkened. Why: pages
placed their own header and dock, home sat off-centre and the wordmark was bland.

## Menu

A refractive glass droplet at the right end of Misty's row stretches into a frosted drawer.
It holds what people expect in a journal app, grouped: the profile (a "Change profile" chip under the name opens `#/profiles`, the chooser page: the people on the device, the other mode, guest mode;
lock), record (new entry, rate the day), my overview (journal, patterns, city,
collection), close people, help me (find a feeling, what now, sandbox), settings by
section, and help and about. Features turned off in Fine-tuning hide their items; kid
mode (switched on the profile page) shows a short list (profile, new entry, journal, city, collection, help). It
closes on the scrim, Escape, a swipe right or a chosen item; the focus stays inside
while it is open and returns to the drop. Settings items open their section of
`#/settings` directly. Rate the day, Lock and the family list join when they exist. Why: three buds were poor and hid settings and help two levels
deep on the profile page; a familiar grouped menu is found without learning.

## Tilt

On a device that reports orientation without asking (Android browsers), the background
answers the phone's tilt: a soft light sheen slides across it and the city layer shifts
a few pixels (parallax), as if light fell on glass. Small, damped, never more than a
glance. Where the browser needs a permission (iOS) it stays off, with no switch. Off with reduced motion and on the still tier. Desktop: the pointer
moves the sheen a little instead.

## The talk position and the composer

- A tap on Misty glides him up to the **talk position**: centred, a little below the
  middle of the screen, full size. What he says (questions, the found feeling's
  meaning, confirmations) appears in a speech bubble **above** him; the city fades.
- **Above** Misty, at the top: the feeling picker (the layered drops of the emotion
  tree, `emotion-model.md`) and the **quick mixer**: the poured feelings shown as
  mixing colours with their strength, the known blend named when two meet. Pouring,
  strength by dragging, Back/cancel/confirm keep their meaning from `product.md` 3.;
  the controls sit in one row under the record types.
- **Below** Misty: the **record type** row. The type decides what the composer asks;
  the feeling picker shows only where the type has feelings.

## Record types

Every entry has exactly one `kind`. Feelings stay optional where marked.

| kind | what it records | feelings |
|---|---|---|
| `mind` (default) | a feeling and where it comes from; Misty keeps asking whether it comes from the body, the partner, the family, the surroundings or the day, and the answer becomes the entry's life areas | required |
| `body` | the state of the body without a feeling: body map marks (region + sensation), pain with strength, body and need states (tired, hungry, ...), sleep (hours, quality) and energy | none |
| `partner` | partner life: needs toward the partner (communication, closeness, touch, romance, time together, help, space, being heard, sex), desire for closeness and for sex, sexual activity and satisfaction with it, the atmosphere between us | optional |
| `partner` | adults only: what I miss and what I would like to give (up to three relationship needs each), the air between us 1-5, feelings; sealed with the profile PIN, no reward | one tap |
| `intimate` | only with "record sex": desire, what happened, satisfaction, all 1-5 or a choice; sealed like `partner` | any one |
| `family` | family life without intimate topics: a person or the whole family, the atmosphere (warmth, tension, being heard, fairness), what I need from them | optional |
| `around` | the world outside the family: work or school, friends, neighbours, community, society; per person or group like family | optional |
| `day` | the rating of a day: a number 0-9 overall and per area, each with an optional short note | none |

- **Day rating.** One record per calendar day, kept apart from the moment entries: a
  quick look back at the whole day. "Overall" is always there; the areas to rate are
  chosen per profile in Fine-tuning (defaults: overall, partner, kids, work, people
  around; also family, health, me, sex when "record sex" is on). Each area is a single
  digit 0-9 (one tap, no slider) with an optional note. Opening it again on the same day
  edits that day's record; a past day can be rated later. Why: a number per area is the
  fastest honest summary and shows over weeks which part of life carries or drains me.
  Patterns show each area's line over time and the city counts it apart from feelings
  (a day rating never moves the district).
- **People.** Family and surroundings entries can name a person or group the profile
  has defined once (mum, dad, brother, a child; boss, colleagues, friend X). Why: how
  I am with each person over time is the value of these types, not one more feeling.
  People are local to the profile, never shared, never sent to a model; patterns can
  show the atmosphere per person.
- **Partner and sex.** The sexual part (desire for sex, activity, satisfaction) shows
  only when the profile turns on "record sex" in Fine-tuning; partner needs work
  without it. There is no separate PIN: the partner type replaces the separate
  intimate diary, and its protection is the profile's own PIN. Never shown in kid,
  guest or shared views unless a single item is shared on purpose with the paired
  partner, from the private list at the top of the journal (needs or ratings only, no text).
- **Profile lock.** A profile with a PIN stays unlocked while I use the app and locks
  itself after a period without activity (default 5 minutes, adjustable in settings:
  1, 5, 15, 60 minutes) and when the app goes to the background for longer than that.
  Intimate data stays encrypted at rest with a key from the profile PIN; a profile
  without a PIN keeps it unencrypted, and Fine-tuning says so next to "record sex".
- **Needs I want from someone.** Some states are a need toward another person, not a
  feeling to express ("I need romance from my partner"). The partner, family and
  around types offer needs as their own pickable items, and the search finds them by
  words; a need can sit next to the feeling behind it (longing, feeling overlooked).

## Finding words with the local model

The search accepts a short phrase ("I need my partner to be romantic"). Plain word
matching against concept, need and alias texts of the active language always runs; when
the on-device model is on, it maps the phrase to up to three ids from the given list of
concepts and needs (the same validated-ids-only rule as `ai-support.md`: the model never
writes visible text). The phrase stays on the device, is not stored and is not part of
any entry.
