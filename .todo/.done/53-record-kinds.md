# 53 - Record types: mind, body, day

Spec: `.specify/home-and-records.md` (Record types). This plan adds `kind` and the three
types without people or partner; plans 54 and 55 add family/around and partner.

Depends on: 52-talk-composer.md
Touches: `src/domain/entry.ts`, `src/domain/journal.ts`, `src/domain/stats.ts`,
`src/domain/snapshot.ts`, `src/data/` (entries store, backup), `src/content/model.json`
(day items), locales, `src/app/Composer.svelte`, new `src/app/kinds/BodyRecord.svelte`,
new `src/app/kinds/DayRecord.svelte`, `src/app/JournalEntries.svelte`, tests.

### Step 1 - The kind field and three types [opus]
- [x] `Entry.kind: 'mind' | 'body' | 'partner' | 'family' | 'around' | 'day'`, default
      `mind` (plan 55 adds `intimate`, plan 59 `diary`: keep the union and the type
      row data-driven so a kind is one list entry); feelings required only for `mind`. `body` data: body map marks
      (existing), pain 0-5 per mark, body/need states (existing set), sleep hours (0-14,
      0.5 steps), sleep quality 1-5, energy 1-5; all optional. `day` data (spec: Day
      rating): `day` (local date `YYYY-MM-DD`, unique per profile: saving an existing
      day replaces it), `ratings: { area, value 0-9, note? (max 280) }[]` with
      `overall` required. Areas: overall, partner, kids, family, work, around, health,
      me, sex; profile setting `dayAreas` (default overall, partner, kids, work, around;
      `sex` is offered in Fine-tuning only once plan 55 adds "record sex"). Alpha: bump
      the DB version, no migration; backup export / import carry `kind` and the new data
      (round-trip test).
      Done: `ENTRY_KINDS`/`isComplete`/`cleanBodyLog` in `domain/entry.ts`, `BodyMark.pain`
      + `withPain` in `body.ts`, new `domain/day.ts` (areas, `dayRecord`, `dayLines`,
      `dayAreasOf`). Decisions: day areas and kinds live in TS like `AREAS`, labels in the
      locales (not `model.json`); a day record's id is `<profile>:day:<date>`, so a re-save
      and an import replace it (import rewrites a day's id to its date); a day sits at now
      when rated today, at 20:00 of a past day. `listEntries` now returns only entries with
      feelings (city, drops, rewards, snapshot keep working unchanged), `listRecords` every
      kind (reminder uses it; the journal and Patterns must switch to it), `saveRecord`
      stores a record without touching the mood, `getDay` reads a date. Stats, districts
      and `buildSnapshot` skip entries without feelings. DB version 10.
- [x] Composer: the type row under Misty lists mind, body, day (partner, family,
      around come in 54/55; keep the list data-driven). `body` and `day` hide the feeling
      picker and show their own compact controls above Misty (drop scales via
      `DropScale.svelte`, the body figure overlay); Misty's bubble asks one thing at a
      time. Confirm saves.
      Done: `RECORD_KINDS`/`offeredKinds`/`BodyLog` in `domain/composer.ts`,
      `kinds/BodyRecord.svelte` (steps energy, sleep, where, states; pain 1-5 per mark
      in the body overlay, none = 0), `kinds/DayRecord.svelte`, `app/record-log.ts`.
      Decisions: kid views and the sandbox offer `mind` only; body states in a body
      record are toggle chips, not poured pools; body and day records are private and
      skip the share step and rewards; a body save has an undo toast, a day save none
      (undo would delete the earlier rating it replaced); search bead and quick mixer
      hide for body/day; Misty asks the first unrated day area.
- [x] `mind`: after the first pour Misty asks "where does it come from?" with beads
      body / partner / family / surroundings / the day / don't know; the answer sets the
      entry's life areas (body -> health, partner -> partner, family -> family, around ->
      work/friends/community chosen in a second bubble, day -> health). Replaces the
      "with whom or what" context drop; where/body/note drops stay.
      Done: `SOURCES`, `chooseSource`, `chooseArea`, `AROUND_AREAS` in `domain/composer.ts`;
      the `relation` and `more` drops and `COMPOSER_AREAS` are gone. Decisions: the first
      feeling poured marks the `source` context drop itself (back leaves it unanswered,
      later pours do not ask again); one answer at a time, the same answer again clears
      it to `self`; around areas toggle together and replace an earlier answer; the
      source itself is composer state only (the entry keeps areas); the bubble chip names
      the answer ("My body"), for around the areas. Kids keep their own areas behind the
      same "where from" drop, without sources; the sandbox never asks.
- [x] Day: a row per chosen area, ten digit beads 0-9 (one tap), a note bead opening one
      line; it opens on today's record when one exists, with a date step back for a
      missed day. Fine-tuning gets the area list.
      Done with the composer step: rows, digits (a second tap clears), note bead, today's
      record loads, date steps back and forward (not past today). Fine-tuning: toggle
      chips under the feature switches (`chooseDayArea` in `profile-state`), `overall`
      shown on and disabled; removing every area stores `['overall']`, so the defaults
      do not come back. Row head is 1.3rem with the note bead overflowing it by negative
      margin (hit area kept): five rows fit the panel at 390x844 without scrolling.
- [x] Journal shows a small kind badge and a one-line summary for body and day entries
      (day: overall digit + the area digits); Patterns get a line per day area over
      time; districts and feeling stats count only entries with feelings; snapshots
      never carry body or day data beyond what they carry today.
      Done: the journal reads `listRecords`; body/day rows show the kind badge, the
      summary (body: energy, sleep hours, sleep quality, pain per mark) and a × that
      deletes with undo. Decisions: a day row reopens the composer on that date
      (`openDayRecord`) to rate it again; a body row has no edit sheet (EntrySheet is
      for feelings), only delete. Patterns: City loads records once and passes the day
      records; "Your days" is a small-multiples list (one sparkline per rated area,
      0-9, over the bucket's 28/180 days, latest digit on the right), shown also while
      the feeling patterns are still sparse. Districts, stats and snapshots already
      skipped entries without feelings (step 1).
- [x] Check: domain unit tests (kind defaults, one day per date, validation, backup
      round trip), e2e: rate today, rate it again (replaced, not doubled), shown in the
      journal; Playwright MCP 390x844.
      Done: `e2e/day.spec.ts` (also checks the Patterns lines), backup test for a missing
      or unknown kind read as `mind`; the rest was already covered by step 1's tests.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

## Done - 2026-12-16
Shipped: `Entry.kind` with mind, body and day (DB version 10, backup carries kinds and
their data); the composer's type row with body and day controls; Misty's "where does it
come from?" for feelings; the day record with ten digits per area, notes and date steps;
the day areas in Fine-tuning; body and day rows in the journal (day reopens the composer,
both delete with undo); "Your days" lines in Patterns; city, stats and snapshots read
feelings only. Skipped for plan 17: e2e for the body record, the Fine-tuning area list
and deleting a record from the journal (checked by hand in the Playwright MCP).
