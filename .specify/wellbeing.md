# Well-being records and the advice loop

The owner's decisions of 2026-12-16. They extend `home-and-records.md` (record types)
and `ai-support.md` (scenarios); where those differ, this file wins until the plans
that implement it rewrite them.

Why: FeelTuner should cover well-being as a whole (feelings, relationships, energy,
mental load, environment, values) without losing its purpose: helping a person move
toward the state they want. So two rules bind every part below:

1. **Every new datum feeds advice.** A structured record (a tap, a digit, a chip, a
   tag) that neither the rules nor the model can use for what-now or a pattern
   sentence is not collected. Private free text (the diary, parked thoughts) and what
   is written for another person (a boundary) are exempt: they serve the person
   directly and never reach a model.
2. **Advice from my own history.** The person may name a **desired state** (calm, focus,
   energy, closeness). Support then uses what preceded their own past moves toward it
   (sources, environment, exercises that helped, anchors), not only general scenarios.

Each part below but the vocabulary can be turned off per profile in Fine-tuning; Misty asks one thing at a
time and everything is skippable, so the day record never becomes a form.

## Emotion vocabulary

About 190 concepts instead of 59. The words and their grouping in the common
feelings wheel (Roberts' wheel, e.g. the Daylio emotion-wheel image) are a base: words
and categories are free to use; the artwork and its exact arrangement are not copied.
Our families stay (they are built on appraisal and drive the ring, districts and
questions); the tree goes three levels below the family wherever natural. Additions
beyond the wheel: longing, impatience, defensiveness, self-compassion, belonging,
focus (flow), fulfilment, serenity. Slovak is written natively. The simple vocabulary keeps `core`.

## Partner: relationship needs

"Love languages" are called **Relationship needs** (sk "Vzťahové potreby") everywhere.
The partner record is a quick tap combination, not a questionnaire: **what would please
me most** (what I miss) and **what I would like to give** my partner, both picked from
the same set of relationship needs (words, time together, touch, help, gifts and
attention, closeness, romance, space, being heard, fun). The sexual part is its own
record type `intimate` (desire, activity, satisfaction), shown only with "record sex"
on; both are protected by the profile PIN (no second PIN), never in kid, guest or
shared views unless one item is shared on purpose.

## Personal diary

Record type `diary`: free text only, no ratings. Encrypted at rest with the key from
the profile PIN like intimate data; never shared, never sent to a model; searchable in
the person's own journal. **Dictation in the app**: a microphone bead in the diary
starts the browser's speech recognition without opening the keyboard; it is offered
only where the browser recognizes speech on the device (an on-device mode the plan
verifies), so no audio leaves the device; elsewhere the keyboard's own dictation is
the way. No Whisper or other downloaded speech model.

The diary is a page, not a feeling record: no feelings, ratings or share level, at most
20 000 characters. A profile without a PIN keeps its pages unencrypted, and the diary
says so once with a way to set a PIN. Feature `diary` in Fine-tuning, on for adults;
a child profile and guests never have it. The composer's diary bead opens a full-height sheet;
the page saves itself 2 s after typing and on close, and a page emptied to nothing goes.
Locking drops the key at once, so at most the last 2 s typed before a lock are lost;
no decrypted text stays on screen. The journal lists the pages (first line, date, a
lock when sealed) and its search matches their words only while the profile is open,
in memory.

On-device speech, checked 2026-12-16: the Web Speech API draft (W3C CG, 27 October
2026) adds a `processLocally` switch on the recognition and the static
`SpeechRecognition.available({langs, processLocally})` (`unavailable`, `downloadable`,
`downloading`, `available`) and `install({langs, processLocally})`; MDN documents
them (pages of 16 November 2026), and starting with `processLocally` but without the
language pack fails with `service-not-allowed`. Which Chrome release ships it was not
confirmed (its Chrome Platform Status page did not load). The app shows the mic only
when `available` answers `available`, `downloadable` or `downloading`; with
`downloadable` the first tap calls `install`, so the browser asks and downloads in that
gesture. A browser that does not keep `processLocally` on gets no dictation. Interim
words show greyed, final ones go in at the caret.

## Day anchor: wins and gratitude

The day record gains optional rows: **anchor of the day** (the best moment), **wins
and steps forward**, **gratitude** (short texts). The journal has a shelf of anchors.
When obstacle or loss feelings lead for 3+ days, what-now shows the latest own win or
anchor (local text, chosen by the rules by recency, never by the model).

## Sources and boundaries

Signed tags of what gave or took energy (nature +, noise -, air +/-, screens -,
movement +, conflict -, music +, crowd -, sleep +/- ...) plus the person's own tags; on
the day record and on any entry. Patterns say which tags go with which district ("n of
m", never a cause). **Boundary now**: a card "I need space until 18:00, contact me only
if ..." shareable with family or partner through the existing share and relay;
lasting boundaries ("what I need from my family") live in the profile.

## Mental load and thought parking

Day rating areas `inner calm` and `focus` (0-9, higher is better). **Park thoughts**: a
quick tool (menu, help me) to write down what spins in the head, optionally "come back
to it at ...", later let go or mark done; private like the diary. Exercises for it are
scenarios (brain dump, box breathing, 5-4-3-2-1, worry postponement, one task with a
timer).

## Environment and values

Day record chips: daylight, outside, nature, movement, a different place, mostly
screens. One tap each, no measuring. **Values compass**: the profile picks 3-5 values;
"Did I live in line with what matters to me?" (a digit per value and a note) can be
recorded any time; Misty reminds once a week on the profile's chosen day with a soft
bead on home, never nagging, nothing counted when skipped.

## Scenario library and the advice loop

- **One file per scenario** (`src/content/scenarios/<id>.json`), language-neutral: id,
  goal, audience (`for`), intent (the pattern it is meant for, as structured signals),
  triggers, avoid_when, steps (ids), **variants** (shades of the advice: e.g. short,
  gentle, practical; texts per locale), the research basis with dated sources, and
  fixtures (fictional histories it must and must not match). At least 15 new
  research-based scenarios beside today's 37 (e.g. behavioural activation, opposite
  action, self-compassion break, cognitive reappraisal, defusion, values-based action,
  three good things, savouring, expressive writing, physiological sigh, progressive
  muscle relaxation, implementation intentions, nature exposure, sleep routine,
  social support). Claims stay modest.
- **Trajectory triggers**: a long stay in one district (dwell days) and a move toward a
  worse neighbour (e.g. harbor -> crossroads -> storm) trigger prevention scenarios
  "how not to end up there", localized, picked by id.
- **Recommendation log**: every offered scenario is stored locally (id, variant, time,
  reason, taken or ignored, did it help yes / partly / no, the district before and a
  few days after as an automatic outcome). The rules weight scenarios by it; the model
  gets per scenario only counts (offered, helped) and chooses ids and a variant from
  the listed ones. A model still never writes visible text.
- **Evaluation**: tests run each scenario's fixtures through the rule engine; a dev
  script (never at runtime) runs the same fixtures through the local model and reports
  how often it picks the scenario meant for the pattern, so scenarios and their
  intents can be tuned largely automatically.
