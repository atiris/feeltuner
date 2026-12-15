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
