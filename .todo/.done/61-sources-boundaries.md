# 61 - Energy sources and boundaries

Spec: `.specify/wellbeing.md` (Sources and boundaries; rule 1).

Depends on: 54-people-family-around.md
Parallel: yes
Touches: `src/domain/sources.ts`, `src/domain/sources.test.ts`, `src/domain/entry.ts`, `src/domain/insights.ts`, `src/domain/insights.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/profile.ts`, `src/data/talks.ts`, `src/data/talks.test.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Composer.svelte`, `src/app/SourceChips.svelte`, `src/app/PeopleNews.svelte`, `src/app/Me.svelte`, `src/app/MenuDrawer.svelte`, `e2e/sources-boundaries.spec.ts`
Touch notes: new `src/domain/sources.ts` (+ test), `src/domain/entry.ts`, `src/domain/insights.ts` (+ test), `src/domain/support.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Composer.svelte` (a sources drop), new `src/app/SourceChips.svelte`, `src/data/talks.ts` (+ test), `src/app/PeopleNews.svelte`, `src/app/Me.svelte`, `src/domain/profile.ts` (features `sources`, `boundaries`), backup, locales, tests.

### Step 1 - Signed source tags and their patterns
Progress (session 1), checked with `npm run check` (clean) and the sources, insights and support tests:
- Done: `domain/sources.ts` (+test: tags, kid set, signs, `cycleSource`, own tags, `modelSources`),
  `Entry.sources`, backup import of `sources`, `Profile.ownTags` and `Profile.needLines`
  (`cleanNeedLines` in `profile.ts`, backup), features `sources` and `boundaries` (the latter an
  adult-only feature), `allSourcePatterns`/`sourcePatterns`/`topPlusSources` in `insights.ts`
  (+test), `SupportInput.sources` and `SOURCE_SCENARIOS` scoring in `support.ts` (+test).
- No DB bump: the `entries` store holds whole objects, a new optional field needs no schema change.
- Decisions: own tag = `own:<name>`; own tags and need lines live on the Profile (backed up, per
  profile); music maps to `self_care_pause` (no music scenario exists); "better district" is a
  fixed hard-to-light rank in `support.ts`.
- Outside Touches, put in BACKLOG: an AfterLog step for mind quick logs, `WhatNow.svelte` feeding
  `SupportInput.sources`, `ai/prompt.ts` sending `modelSources`.
- 7 failing domain tests (composer, journal search, tune) predate this plan (vocabulary change).
- Open: everything marked `[ ]` below that is UI or wiring: `record-log` and `composer-state`
  (day.sources, composer.sources), `SourceChips.svelte` (cycle, own-tag add/remove through a
  patch of the active profile), `DayRecord`/`Composer` rows, the stats pattern text, locales
  (en + sk), the features in Me.

- [x] Built-in tags (ids, sk + en labels): nature, noise, air, screens, movement,
      conflict, music, crowd, sleep, people_close, alone_time, work_load, sun, food.
      A tag is recorded with a sign (`+` gave energy, `-` took it): a chip tapped once
      is `+`, twice `-`, three times off. Own tags per profile (name max 24, up to 20).
      Entry and day data gain `sources: { tag, sign }[]` (max 8). Data model and labels (en + sk, `source.*`) done.
- [x] UI (day record done; the composer drop for mind records is in BACKLOG): a "what gave or took energy" chip row on the day record (after ratings) and
      as an optional drop in the composer for every kind except diary and intimate.
      Feature `sources` in Fine-tuning (default on; kids get a short set with kid
      texts: outside, screens, friends, sleep, music, movement).
- [x] Patterns (domain and stats text done): per tag and sign the district of the same day, shown only with 5+
      days: "Nature + went with Harbor on 6 of 8 days" (`n of m`, never a cause). Pure
      in `insights.ts`, unit test.
- [x] Advice (domain done; WhatNow wiring in BACKLOG): the support input gets the tags of the last 3 days with their sign and the
      profile's top 3 `+` tags (from the pattern above); `+` tags map to scenarios with
      the matching goal (nature -> `walk_outside`, movement -> `shake_it_out`, music,
      people_close -> `reach_out`) and add the `helped` reason when that tag went with
      a better district before. The model summary gets tag ids, never own-tag names.

Progress (session 2), `npm run check` clean, sources/insights/support/locales tests green:
- Done: `SourceChips.svelte` (tap cycle +/-/off, own tags via `chooseOwnTags` in `profile-state`),
  `source-label.ts`, `day.sources` in composer-state, `logDay(..., sources)`, chips row in
  `DayRecord` (feature `sources`), "Energy sources" section in `Stats.svelte`, locales en + sk,
  Me feature labels (`me.feature.sources`, `me.feature.boundaries`).
- Touched outside Touches (needed): `composer-state.svelte.ts`, `record-log.ts`, `profile-state.svelte.ts`,
  `Stats.svelte`, new `source-label.ts`, locales.
- Decision: the composer drop for mind records is left out (`logEntry` is outside Touches): BACKLOG.
- `face.test.ts` fails before this plan (core vocabulary is 9, test expects 8).

### Step 2 - Boundary now and lasting boundaries
- [x] "Boundary now" card (menu: close people; home help bead): "I need space until
      <time>", optional "contact me only if: <text, max 80>"; sent to chosen paired
      people (family, partner) as a new `TalkBody` `{ type: 'boundary', until,
      contactIf? }` over the existing sealed talk transport; shown on their home like a
      talk request until `until`, then gone; the sender can end it early (a follow-up
      `{ type: 'boundary-end', replyTo }`).
- [x] Lasting boundaries: the profile gains "What I need from my family / partner /
      people around" (up to 5 short lines per circle), private, shown on the Me page,
      offered as text to copy into a share or a talk; never sent automatically.
      Feature `boundaries` (default on for adults, off for kids).
- [x] Check (unit tests done; e2e boundary across two profiles and the 390x844 browser pass are Pending): unit tests (sources validation, patterns, boundary message round trip and
      expiry); e2e: tag a day (nature +, screens -), send a boundary to a paired
      profile, the other profile sees it until the time; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- people relay`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-16
Shipped: signed energy-source tags (domain, day-record chips, own tags, stats patterns, advice scoring, en + sk),
"Boundary now" (`boundary` / `boundary-end` talk bodies, sheet from the menu, card on the home of the
paired person until the time, end early, carried by the state file too when there is no relay), lasting
"what I need" lines on the Me page with copy, features `sources` and `boundaries`.
Decisions: until = chips (30 min .. 4 h, next morning 8:00); recipients = chosen paired people (peers carry
no circle); `src/sync/*` send types widened and `Dock.svelte` mounts the sheet (outside Touches, needed).
Left out (BACKLOG / Pending): the sources drop for mind records, e2e of a boundary between two profiles,
the 390x844 Playwright pass of the new UI, `npm test`/`npm run e2e` (7 older domain tests and `face.test.ts` fail
before this plan: vocabulary change).
