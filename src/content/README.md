# Content

- `model.json` - the language-neutral emotion model (concepts, body and need states,
  question graph, blends, districts, what-now step goals). Types and the validator
  live in `src/domain/model.ts`; `src/domain/model.test.ts` checks references,
  reachability and that every model text exists in English.
- `locales/<lang>.json` - every text, flat keys. Model texts use the keys built in
  `textKeys` (`concept.<id>.label`, `advice.concept.<id>.step.<goal>`, ...).
  `concept.<id>.aliases` is a comma-separated list used for search and quick log.

- `scenarios/`, `articles/`, `questions/` - one file per scenario, per article and
  language, per question category and language; how to add them is in the root
  [README](../../README.md#adding-content).

Texts are licensed CC BY 4.0.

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
