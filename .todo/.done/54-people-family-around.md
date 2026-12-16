# 54 - People, family and surroundings records

Spec: `.specify/home-and-records.md` (Record types, People, Needs I want from someone),
`.specify/wellbeing.md` (rule 1: every datum feeds advice).

Depends on: 53-record-kinds.md
Touches: new `src/domain/people.ts` (+ test), `src/data/` (people store, backup),
`src/domain/share.ts` (needs list), `src/content/model.json`, locales,
`src/app/Composer.svelte`, new `src/app/kinds/PeopleRecord.svelte`, `src/app/Me.svelte`
(people editor), `src/app/City.svelte` patterns, `src/domain/support.ts`,
`src/ai/prompt.ts`, tests.

### Step 1 - People and the two types
- [x] `Person { id, profileId, name (max 40), circle: 'family' | 'around', role }`;
      family roles: mother, father, sibling, child, grandparent, partner's family, other;
      around roles: boss, colleague, friend, neighbour, teacher, classmate, group, other.
      Stored per profile; in backup; never in snapshots, never sent to a model.
      Alpha: bump the DB version.
- [x] Needs: extend `NEEDS` with `appreciation`, `fairness`, `fun` (texts sk + en,
      kid mode keeps the old set). Partner needs (romance, closeness, ...) are not
      added here: plan 55 brings them as the separate Relationship needs set
      (`.specify/wellbeing.md`).
- [x] `family` and `around` types in the composer row: first a person bead row (defined
      people of that circle + "the whole family" / "people around" + "add person"
      inline), then atmosphere scales (warmth, tension, being heard, fairness; 1-5,
      each optional), what I need from them (needs), optional feelings from the picker.
- [x] Me page: "People" list to add, rename, delete (delete keeps entries, shows "a
      deleted person").
- [x] Patterns: per person the average warmth and tension over the last 30 days, only
      with 3+ entries for that person.
- [x] Advice (`wellbeing.md` rule 1): the rule engine input (`src/domain/support.ts`)
      gets per circle the tension trend of the last 14 days (rising = the last 3
      entries of one person or group above their 30-day mean); rising tension adds the
      `area` reason to scenarios triggered by `family` or `work`/`friends` areas
      (e.g. `say_boundary`, `talk_to_colleague`). Names never enter the input, only
      the circle; the model summary gets one line "tension rising in family|around".
      Unit test for the trend.
- [x] Check: people domain tests, backup round trip, e2e: add mum, log a family entry,
      see it in the journal; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

## Progress
- 2026-12-16: domain `people.ts` (+ test), `people` store (DB v11), backup, wipe, 3 new needs
  (kid mode keeps `KID_NEEDS`), `risingTension` into `SupportInput`/prompt/WhatNow done.
  Entry has `personId` and `atmosphere`. Decision: the rising rule adds a weight-2 `area`
  hit to scenarios whose `areas` trigger names family (circle family) or work/friends
  (circle around). `app/people-list.svelte.ts` holds the reactive people list for the
  composer, Me and Patterns; `composer.circle` state exists but `RECORD_KINDS` still lacks
  `family`/`around` until the PeopleRecord UI lands (the kind row would not type-check).
  Left: composer UI (feelings via a `composer.circle.picking` toggle that shows the picker
  in place of the panel; `logCircle` in `record-log.ts`, saved private, with feelings
  through `saveRewarded`), Me people list, Patterns per person, locales, e2e + MCP check.

## Done - 2026-12-16
Shipped: `family` and `around` record types (PeopleRecord with who / air / needs / feelings steps; the
feelings step swaps in the picker via `composer.circle.picking`, tapping a kind bead returns), `logCircle`
(private; with feelings it earns the reward and sets the drop mood), Me "People and groups" editor
(add, rename, delete), journal rows (person, scales, needs, feelings), Patterns per-person warmth and
tension (3+ entries in 30 days), locales sk + en, `e2e/circle.spec.ts`; checked at 390x844 with
screenshots. Decisions: new keys use the `circle.*`/`atmosphere.*` prefixes because `people.*` is the
pairing screen; circle records get no context drops (source, place, note) in the picker.
Left out for plan 17: unit tests of `logCircle`, e2e of the feelings step and of Me rename/delete.
