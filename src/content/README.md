# Content

- `model.json` - the language-neutral emotion model (concepts, body and need states,
  question graph, blends, districts, what-now step goals). Types and the validator
  live in `src/domain/model.ts`; `src/domain/model.test.ts` checks references,
  reachability and that every model text exists in English.
- `locales/<lang>.json` - every text, flat keys. Model texts use the keys built in
  `textKeys` (`concept.<id>.label`, `advice.concept.<id>.step.<goal>`, ...).
  `concept.<id>.aliases` is a comma-separated list used for search and quick log.

Texts are licensed CC BY 4.0.

## Coverage cross-check (2026-12-15)

Source: the emotion overview image on https://daylio.net/how-to-track-moods/ (a
feelings wheel; page dated 2021-06-18). Used only to spot gaps; no grouping, wording
or artwork was copied.

Every word of the wheel is covered by a concept, an alias, a body state or a blend:

| Wheel words | Covered by |
|---|---|
| scared, frightened, horrified, persecuted, threatened | `fear` |
| anxious, nervous, insecure | `anxiety` (insecure also `inadequacy`) |
| out of control | `panic` |
| stressed, pressured, rushed, busy, overwhelmed | `stress` (overwhelmed also body state `overloaded`) |
| tired, sleepy | body state `tired` |
| mad, furious, infuriated, aggressive, hostile, provoked, indignant | `anger` |
| annoyed | `irritation` |
| frustrated | `frustration` |
| bitter, resentful | `resentment` |
| dismissive | `contempt` |
| critical, judgmental, disapproving, sceptical | `disapproval` |
| repelled, revolted, nauseated, appalled, detestable, awful | `disgust` |
| hesitant | `ambivalence` |
| disappointed, let down, disillusioned | `disappointment` |
| hurt, depressed | `sadness` (clinical depression is not a feeling label; `hopelessness` and `emptiness` cover the states) |
| despair | `hopelessness` |
| lonely, isolated, abandoned | `loneliness` |
| empty, numb, apathetic, indifferent, distant, withdrawn, bored | `emptiness`, `boredom` |
| powerless, helpless, weak, victimised | `helplessness` |
| guilty, remorseful | `guilt` |
| ashamed, humiliated, worthless | `shame` (humiliated also blend `humiliation`) |
| embarrassed | `embarrassment` |
| inferior, inadequate, insignificant | `inadequacy` |
| jealous | `jealousy` |
| rejected, excluded, ridiculed | `felt_rejected` |
| disrespected | `felt_overlooked` |
| betrayed, violated | `betrayed` |
| vulnerable, fragile, sensitive, exposed | `vulnerability` |
| startled, shocked, dismayed, amazed | `surprise` |
| confused, perplexed, unfocussed | `confusion` |
| astonished, awe | `awe` |
| excited, eager, energetic, inspired, creative | `enthusiasm`, `anticipation` |
| interested, curious, inquisitive | `curiosity` |
| joyful, happy | `joy` |
| playful, cheeky | `amusement` |
| proud, successful | `pride` |
| confident, courageous, powerful | `confidence` |
| content | `contentment` |
| peaceful | `calm` |
| free | `relief` |
| accepted, respected | `felt_accepted` |
| valued, loving, intimate | `felt_loved`, `affection` |
| trusting | `felt_safe` |
| thankful | `gratitude` |
| hopeful, optimistic | `hope` |

Added because of the comparison: `stress`, `inadequacy`, `confidence`, `betrayed`
(not in the owner's family examples). Left out: "aroused" (ambiguous, sexual
meaning belongs to the intimate diary, not the shared model).

## Slovak wording (2026-12-15)

`sk.json` is written natively. It speaks to adults and kids with "ty", in the generic
masculine where Slovak grammar needs a gender ("vyskúšal si"); advice for someone close
refers to them as "on" ("pomôž mu"). Labels that would need a gendered adjective or
participle ("milovaný/á") are short gender-free phrases instead. Where no 1:1 word
exists, the label is the nearest native word and the gloss carries the nuance:

| Concept | EN | SK | Note |
|---|---|---|---|
| `worry` | Worry | Obavy | plural is the natural form; "starosti" is an alias |
| `resentment` | Resentment | Zatrpknutosť | "krivda" is the wrong done, "zášť" too hostile; both are aliases |
| `grief` | Grief | Žiaľ | "smútok" also covers mourning; žiaľ marks the deep, long one |
| `embarrassment` | Embarrassment | Rozpaky | "trápnosť" describes the situation, not the feeling |
| `inadequacy` | Not good enough | Nestačím | "nie som dosť dobrý" is gendered; "menejcennosť" is too heavy |
| `anticipation` | Anticipation | Tešenie sa | "očakávanie" is neutral and can be anxious |
| `awe` | Awe | Úžas | úžas also means amazement; the gloss adds the feeling of being small |
| `acceptance` | Acceptance | Zmierenie | "prijatie" would clash with `felt_accepted` |
| `nostalgia` | Nostalgia | Clivota | native word for the sweet ache; "nostalgia" is an alias |
| `ambivalence` | Ambivalence | Rozpoltenosť | native word, no loan |
| `felt_loved` | Loved | Ľúbia ma | gender-free; "ľúbiť" is warmer than "milovať" |
| `felt_accepted` | Accepted | Patrím sem | belonging, gender-free |
| `felt_heard` | Heard | Vypočuli ma | gender-free |
| `felt_safe` | Safe | V bezpečí | gender-free |
| `felt_rejected` | Rejected | Odmietli ma | gender-free |
| `felt_overlooked` | Overlooked | Prehliadli ma | gender-free |
| `felt_misunderstood` | Misunderstood | Nerozumejú mi | gender-free |
| `betrayed` | Betrayed | Zradili ma | gender-free |
| body states | Tired, Hungry, Overloaded, Restless | Únava, Hlad, Zahltenie, Nepokoj v tele | nouns instead of gendered adjectives |
| `need_heard` | Need to be heard | Potrebujem sa vyrozprávať | the natural phrase for wanting a listener |
| blend `sublime` | Sublime | Posvätná hrôza | the Slovak idiom for wonder mixed with fear |
| blend `spur` | Spur | Hnací motor | "ostroha" is not used figuratively |

## Help

`help.<topic>` holds one markdown page per topic (`how`, `system`, `mixed`, `city`,
`what_now`, `questions`, `kids`, `sharing`, `data`, `language`). Allowed subset, checked
by `locales.test.ts`: a `# ` title on the first line, `##`/`###` headings, paragraphs,
`- ` and `1. ` lists, `**bold**`, `*italic*` and links to `#/...` or `https://...`. No HTML, code, tables or quotes.
The five universal questions (`help.questions`) follow the question graph's root order:
pleasant, energy, direction (toward, against, away, missing), control, focus and time.
