# 60 - Day anchor, wins and gratitude

Spec: `.specify/wellbeing.md` (Day anchor: wins and gratitude; rule 1).

Depends on: 53-record-kinds.md
Parallel: yes
Touches: `src/domain/entry.ts`, `src/domain/whatnow.ts`, `src/domain/whatnow.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/domain/profile.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/data/backup.test.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Journal.svelte`, `src/app/WhatNow.svelte`, `e2e/day-anchors.spec.ts`
Touch notes: `src/domain/entry.ts` (day data), `src/domain/whatnow.ts` (+ test), `src/domain/support.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Journal.svelte` (anchors shelf), `src/app/WhatNow.svelte`, `src/domain/profile.ts` (feature `anchors`), backup, locales, tests.

### Step 1 - Anchor rows, the shelf and the low-days reminder
- [ ] Day data gains optional `anchor` (the best moment, max 200), `wins` (up to 3
      texts, max 120 each) and `gratitude` (up to 3 texts, max 120 each). Alpha: bump
      the DB version. Backup round trip.
- [ ] Day record: after the ratings, Misty asks one row at a time ("What was the best
      moment today?", "Anything that moved you forward?", "Something you are
      grateful for?"), each skippable with one tap; a row the person skipped three days
      in a row is not asked again for 7 days (the day record must not become a form).
      Feature `anchors` in Fine-tuning (default on; kids get only the anchor row with
      kid texts).
- [ ] Journal: an "Anchors" shelf (tab or section at the top of the journal) listing
      anchors and wins newest first, tap opens the day.
- [ ] What-now: when obstacle or loss families lead the last 3+ days (the existing
      family share per day, leading = the largest share that day), what-now shows the
      latest own anchor or win (newest first, skip one already shown today) as a card
      above the scenarios: "On <date> you wrote: <text>". Chosen by the rules only, the
      texts never go to a model. Pure function in `whatnow.ts` with a unit test.
- [ ] Advice input: the count of anchor/win days in the last 14 days becomes a rule
      signal; under 2 it adds the `general` reason to `savor_it`, `gratitude_three` and
      `save_what_worked`.
- [ ] Check: e2e: rate today with an anchor and a win, log three low days (fixture
      clock), what-now shows the win; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow journal`, `git diff --check`; move
to `.todo/.done/`.
