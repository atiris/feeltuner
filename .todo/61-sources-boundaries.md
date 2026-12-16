# 61 - Energy sources and boundaries

Spec: `.specify/wellbeing.md` (Sources and boundaries; rule 1).

Depends on: 54-people-family-around.md
Parallel: yes
Touches: `src/domain/sources.ts`, `src/domain/sources.test.ts`, `src/domain/entry.ts`, `src/domain/insights.ts`, `src/domain/insights.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/profile.ts`, `src/data/talks.ts`, `src/data/talks.test.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Composer.svelte`, `src/app/SourceChips.svelte`, `src/app/PeopleNews.svelte`, `src/app/Me.svelte`, `src/app/MenuDrawer.svelte`, `e2e/sources-boundaries.spec.ts`
Touch notes: new `src/domain/sources.ts` (+ test), `src/domain/entry.ts`, `src/domain/insights.ts` (+ test), `src/domain/support.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Composer.svelte` (a sources drop), new `src/app/SourceChips.svelte`, `src/data/talks.ts` (+ test), `src/app/PeopleNews.svelte`, `src/app/Me.svelte`, `src/domain/profile.ts` (features `sources`, `boundaries`), backup, locales, tests.

### Step 1 - Signed source tags and their patterns
- [ ] Built-in tags (ids, sk + en labels): nature, noise, air, screens, movement,
      conflict, music, crowd, sleep, people_close, alone_time, work_load, sun, food.
      A tag is recorded with a sign (`+` gave energy, `-` took it): a chip tapped once
      is `+`, twice `-`, three times off. Own tags per profile (name max 24, up to 20).
      Entry and day data gain `sources: { tag, sign }[]` (max 8). Alpha: bump the DB.
- [ ] UI: a "what gave or took energy" chip row on the day record (after ratings) and
      as an optional drop in the composer for every kind except diary and intimate.
      Feature `sources` in Fine-tuning (default on; kids get a short set with kid
      texts: outside, screens, friends, sleep, music, movement).
- [ ] Patterns: per tag and sign the district of the same day, shown only with 5+
      days: "Nature + went with Harbor on 6 of 8 days" (`n of m`, never a cause). Pure
      in `insights.ts`, unit test.
- [ ] Advice: the support input gets the tags of the last 3 days with their sign and the
      profile's top 3 `+` tags (from the pattern above); `+` tags map to scenarios with
      the matching goal (nature -> `walk_outside`, movement -> `shake_it_out`, music,
      people_close -> `reach_out`) and add the `helped` reason when that tag went with
      a better district before. The model summary gets tag ids, never own-tag names.

### Step 2 - Boundary now and lasting boundaries
- [ ] "Boundary now" card (menu: close people; home help bead): "I need space until
      <time>", optional "contact me only if: <text, max 80>"; sent to chosen paired
      people (family, partner) as a new `TalkBody` `{ type: 'boundary', until,
      contactIf? }` over the existing sealed talk transport; shown on their home like a
      talk request until `until`, then gone; the sender can end it early (a follow-up
      `{ type: 'boundary-end', replyTo }`).
- [ ] Lasting boundaries: the profile gains "What I need from my family / partner /
      people around" (up to 5 short lines per circle), private, shown on the Me page,
      offered as text to copy into a share or a talk; never sent automatically.
      Feature `boundaries` (default on for adults, off for kids).
- [ ] Check: unit tests (sources validation, patterns, boundary message round trip and
      expiry); e2e: tag a day (nature +, screens -), send a boundary to a paired
      profile, the other profile sees it until the time; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- people relay`, `git diff --check`; move to
`.todo/.done/`.
