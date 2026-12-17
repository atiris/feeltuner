# Communication help - research (ds-13)

WHAT: 12 support scenarios on how to talk with people (partner, family, kids, friends,
colleagues, strangers when lonely) and 3 articles that go further than a step can. WHY: the
owner finds communication a frequent problem and asked for advice offered when the
records show talking with someone matters now (`.specify/guidance.md`, Communication
help). Two pieces are the owner's own, found helpful: go deeper in one topic instead of
topic after topic, and do not close the talk with a yes / no when you want it to go on.

Every source below was checked on 2026-12-17; the same list goes into each scenario
file's `sources`. Claims stay modest ("may help", "many people find", "in studies people
felt"): most of this research is correlational, done with students or couples in a lab,
or is practice guidance rather than a trial. No number from a study goes into a user
text.

## Signals the app has

The scenarios can only answer what the records hold (`Scenario` in `src/domain/model.ts`):

- concepts: `loneliness`, `isolated`, `distant`, `longing`, `homesick`, `felt_overlooked`,
  `felt_excluded`, `felt_misunderstood`, `felt_rejected`, `disrespected`, `resentment`,
  `irritation`, `frustration`, `anger`, `sadness`, `embarrassment`, `self_conscious`
  ("felt unheard" is the relationship need `heard` or `felt_overlooked`, there is no
  concept of that name)
- life areas of the entry and how often (`partner`, `family`, `kids`, `friends`, `work`)
- rising tension in a people group (`tension`: family, work, school, friends,
  neighbours), a partner relationship need missed (`relNeedMissed`; the partner record's
  `heard`, `words`, `time_together`, ...), the people-close energy source
- intensity range; `avoid_when` for panic / fear (body first, talk later)

A talk request has no own trigger; the partner record's missed need is the signal that
carries it (as in `partner_talk_request`).

## The scenarios

### go_deeper_one_topic - reconnect, self (owner)
- What: instead of hopping topic to topic, stay with one thing the other person said and
  ask one more about it ("what was that like for you?"); share something real of your
  own back.
- Evidence: in a series of experiments strangers expected deep talks to be more awkward
  and less pleasant than they turned out to be, and underestimated how much the other
  person wanted to go deeper (Kardas, Kumar, Epley 2022). Lab talks between strangers;
  the text says "people often enjoy it more than they expect".
- Signals: `loneliness`, `distant`, `longing`, `felt_overlooked`; areas friends,
  partner, family. Article `keep-the-talk-going`.
- Sources: https://doi.org/10.1037/pspa0000281

### open_questions_keep_talk - reconnect, self (owner)
- What: when you want the talk to go on, do not answer with a bare yes / no; add a
  detail and hand a question back; ask open questions (what, how) and follow-up
  questions on what was just said.
- Evidence: people who asked more questions, follow-up questions in particular, were
  liked more by their partners in conversation, and people did not expect it (Huang,
  Yeomans, Brooks, Minson, Gino 2017). Effect measured on liking in short talks, not on
  loneliness; the text promises nothing more than "talks often go easier".
- Signals: `felt_excluded`, `isolated`, `self_conscious`, `embarrassment` with area
  friends; tension in friends. Article `keep-the-talk-going`.
- Sources: https://doi.org/10.1037/pspi0000097

### summarize_before_reply - express, self
- What: when you feel misunderstood, first say back in a sentence what you heard and
  ask "did I get it?"; only then give your side, and ask them to do the same.
- Evidence: in first conversations people who got paraphrasing (active listening)
  responses felt more understood than with advice or plain acknowledgement; the
  differences were small (Weger, Castle Bell, Minei, Robinson 2014). Students, short
  talks with confederates.
- Signals: `felt_misunderstood`, `felt_overlooked`; areas partner, family; relationship
  need missed. Avoid panic / fear.
- Sources: https://doi.org/10.1080/10904018.2013.813234

### i_statements - express, self
- What: say what you saw, what you felt and what you need ("When ..., I felt ... I
  need ..."), instead of "you always ...".
- Evidence: mixed and modest. In couples' problem talks, more "I" and less "you" went
  with higher satisfaction (Simmons, Gordon, Chambless 2005, correlational); in a lab
  study listeners did not react differently to "I" and "you" phrasing of negative
  feelings (Bippus, Young 2005). The practice is the core of nonviolent communication
  (Rosenberg). The text sells it as "easier to hear", not as a fix.
- Signals: `resentment`, `irritation`, `frustration`; areas partner, family, work;
  tension in family or work. Avoid panic / fear. Article `when-talk-gets-tense`.
- Sources: https://petercgordon.web.unc.edu/wp-content/uploads/sites/17516/2018/08/SimmonsGordonChamblessPsychSci2005.pdf,
  https://www.cnvc.org/learn/what-is-nvc (Bippus, Young 2005, J. Applied Communication
  Research 33(1):26-45, cited by title only: its DOI could not be confirmed)

### soft_startup - express, self
- What: start a hard topic gently: one topic, no blame in the first sentence, begin with
  something you appreciate or with your own part.
- Evidence: in a newlywed study how a conflict talk started went with how it went on and
  later outcomes (Gottman, Coan, Carrere, Swanson 1998); later work did not always
  replicate the prediction. The text: "the first sentence often sets the tone".
- Signals: area partner with `irritation`, `frustration`, `resentment`; relationship
  need missed. Avoid panic / fear. Article `when-talk-gets-tense`.
- Sources: https://doi.org/10.2307/353438

### conflict_pause - express, self
- What: when a quarrel floods you (heart racing, cannot listen), say "I need a break,
  let's go on at ..."; at least twenty minutes doing something calming, not rehearsing
  the fight; come back at the agreed time.
- Evidence: practice guidance of the Gottman Institute based on its couples' research;
  the twenty minutes is their rule of thumb, not a measured threshold, so the text says
  "about twenty minutes".
- Signals: `anger`, `irritation`, `resentment` at intensity 4-5 with area partner or
  family. Article `when-talk-gets-tense`.
- Sources: https://www.gottman.com/blog/flooding/

### turn_toward_bids - reconnect, self
- What: notice small bids for attention (a remark, a sigh, a "look at this") and turn
  toward them with a word or a look; ask for the same openly.
- Evidence: Gottman's newlywed observations: couples who stayed together turned toward
  each other's bids more often. Observational, from the Institute's own research; the
  text gives no percentage.
- Signals: relationship need missed (`heard`, `words`, `time_together`), `distant`,
  `felt_overlooked`, area partner.
- Sources: https://www.gottman.com/blog/turn-toward-instead-of-away/

### validate_first - reconnect, someone close
- What: before advice, tell them their feeling makes sense ("no wonder you are upset,
  when ...") without agreeing with everything.
- Evidence: in a lab stressor, people who got invalidating responses had more negative
  feeling, higher heart rate and skin conductance than people who got validating ones
  (Shenk, Fruzzetti 2011). Students, one task.
- Signals: someone close with sadness, frustration, hurt, disappointment. Differs from
  `listen_first` (reflect, ask what they want) by naming the feeling as understandable.
- Sources: https://doi.org/10.1521/jscp.2011.30.2.163

### message_old_friend - reconnect, self
- What: send one short message to someone you have not talked to for a while ("I
  thought of you because ...") with no need for a long reply.
- Evidence: in preregistered experiments people underestimated how much others
  appreciated being reached out to, more so when the contact was a surprise (Liu, Rim,
  Min, Min 2023).
- Signals: `loneliness`, `isolated`, `homesick`, `longing`; people-close source missing.
  Differs from `reach_out` (call someone close now) by the low-pressure message.
  Article `reaching-out-when-lonely`.
- Sources: https://pubmed.ncbi.nlm.nih.gov/35816566/

### hello_to_stranger - reconnect, self
- What: a short friendly exchange with someone you meet (a neighbour, a shop
  assistant): a greeting, one question, one thank you.
- Evidence: commuters asked to talk to a stranger reported a more pleasant ride than
  those asked to sit alone, opposite to what they predicted (Epley, Schroeder 2014);
  more daily interactions with weak ties went with more belonging and better mood
  (Sandstrom, Dunn 2014, correlational).
- Signals: `loneliness`, `isolated`, `felt_excluded`; tension in neighbours. Article
  `reaching-out-when-lonely`.
- Sources: https://pubmed.ncbi.nlm.nih.gov/25019381/,
  https://doi.org/10.1177/0146167214529799

### emotion_coach_child - reconnect, self
- What: when the child is upset, get down to their height, name the feeling ("you are
  angry the game ended"), accept the feeling, limit the behaviour, then solve it
  together.
- Evidence: parents' emotion coaching went with children's better emotion regulation
  in a longitudinal family study (Gottman, Katz, Hooven 1996, small sample); the CDC's
  parenting guidance gives the same practical steps. Differs from `kids_calm_first`
  (the parent's own body first).
- Signals: area kids with `frustration`, `sadness`, `helplessness`, `worry`; tension in
  family. Avoid at intensity 5 (calm first).
- Sources: https://doi.org/10.1037/0893-3200.10.3.243,
  https://www.cdc.gov/parenting-toddlers/communication/index.html

### curious_not_certain - express, self
- What: before a hard talk at work, write what you know, what you assume and one
  question you will ask first; go in curious about their side, then say yours.
- Evidence: practice guidance of the Harvard Negotiation Project ("Difficult
  Conversations", Stone, Patton, Heen): move from certainty to curiosity, separate
  intent from impact. Not a trial; the text stays practical.
- Signals: area work, tension in work, `felt_misunderstood`, `disrespected`,
  `frustration`. Differs from `talk_to_colleague` (ask for a talk) by preparing it.
- Sources: https://www.penguinrandomhouse.com/books/331191/difficult-conversations-by-douglas-stone-bruce-patton-and-sheila-heen-foreword-by-roger-fisher/

## Articles

- `keep-the-talk-going`: both owner examples (one topic deeper, no bare yes / no),
  follow-up and open questions, sharing back, what to do after a silence. Referenced by
  `go_deeper_one_topic` and `open_questions_keep_talk`.
- `when-talk-gets-tense`: soft start-up, one topic, "I" sentences, say back before
  answering, the pause when flooded, coming back. Referenced by `soft_startup`,
  `i_statements`, `conflict_pause`.
- `reaching-out-when-lonely`: a message to an old friend, small talk with weak ties,
  that it is normal to feel awkward, where to turn when loneliness is heavy. Referenced
  by `message_old_friend`, `hello_to_stranger`.

## Left out

- Numbers and percentages (86 % turning toward, twenty minutes of stress hormones):
  the evidence behind them is thin or the Institute's own.
- Fast-friends questions (Aron 1997) as a scenario: a stranger lab procedure, overlaps
  `go_deeper_one_topic`; may become part of the question game (ds-14).
- Active-constructive responding to good news (Gable 2004): no signal for a close
  person's good news yet.
