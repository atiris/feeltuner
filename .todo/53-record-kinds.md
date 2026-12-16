# 53 - Record types: mind, body, day

Spec: `.specify/home-and-records.md` (Record types). This plan adds `kind` and the three
types without people or partner; plans 54 and 55 add family/around and partner.

Depends on: 52-talk-composer.md
Touches: `src/domain/entry.ts`, `src/domain/journal.ts`, `src/domain/stats.ts`,
`src/domain/snapshot.ts`, `src/data/` (entries store, backup), `src/content/model.json`
(day items), locales, `src/app/Composer.svelte`, new `src/app/kinds/BodyRecord.svelte`,
new `src/app/kinds/DayRecord.svelte`, `src/app/JournalEntries.svelte`, tests.

### Step 1 - The kind field and three types [opus]
- [ ] `Entry.kind: 'mind' | 'body' | 'partner' | 'family' | 'around' | 'day'`, default
      `mind`; feelings required only for `mind`. `day` data: sleep hours (0-14, 0.5
      steps), sleep quality 1-5, food (regular / skipped / too much), movement minutes,
      time outside minutes, screen time (low / normal / high), energy 1-5; every field
      optional. `body` data: body map marks (existing), pain 0-5 per mark, body/need
      states (existing set). Alpha: bump the DB version, no migration; backup export /
      import carry `kind` and the new data (round-trip test).
- [ ] Composer: the type row under Misty lists mind, body, day (partner, family,
      around come in 54/55; keep the list data-driven). `body` and `day` hide the feeling
      picker and show their own compact controls above Misty (drop scales via
      `DropScale.svelte`, the body figure overlay); Misty's bubble asks one thing at a
      time. Confirm saves.
- [ ] `mind`: after the first pour Misty asks "where does it come from?" with beads
      body / partner / family / surroundings / the day / don't know; the answer sets the
      entry's life areas (body -> health, partner -> partner, family -> family, around ->
      work/friends/community chosen in a second bubble, day -> health). Replaces the
      "with whom or what" context drop; where/body/note drops stay.
- [ ] Journal shows a small kind badge and a one-line summary for body and day entries;
      stats and districts count only entries with feelings; snapshots never carry body
      or day data beyond what they carry today.
- [ ] Check: domain unit tests (kind defaults, validation, backup round trip), e2e: a
      day entry saved and shown in the journal; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
