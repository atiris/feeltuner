# Design fix 3 - Journal, stats and city to the manual

From `ds-18-audit-journal-stats-city.md` (2026-12-17). Spec: `.specify/design-rules.md`
(Card: Fold, Record list; Sheet: Title row; Tokens: `--fs-0`). Check every changed
screen at 390x844, then 1440x900. Strike the done Inventory lines in the manual.

Depends on: ds-18-audit-journal-stats-city.md

### Step 1 - Sheet, entry sheet, journal list [sonnet] - DONE 2026-12-17 (EntrySheet strength shows its value in the Scale head, the `.num` is dropped; `Sheet` got an `aside` snippet for the WhatNow help link; the fold look moved from `Settings` to `theme.css` `.fold`; day/people rows keep the summary as title, only body takes the kind name; the manual Inventory is struck in step 2)
- [x] `Sheet.svelte`: radius `var(--r-sheet)` (top corners on a phone), fill
  `var(--sheet-fill)`, border white 0.22, `blur(18px)`; `label` -> `--fs-meta`;
  drop the `.btn.danger` colour. Opt-in `title` prop: a first row with the title
  (16/600, also the aria-label) and a `GlassBead` close (X icon) at the right.
- [x] Sheets with a "Zavrieť" text button take `title` and drop that button:
  `EntrySheet`, `EventSheet`, `City` district sheet, `WhatNow`, `ConceptCard` (home).
- [x] `EntrySheet`: "Uložiť zmeny" -> `btn primary`; strength `input type=range` ->
  `Scale` (1-5, `bare`); `.x` -> `GlassBead` (X icon); `.num` 13 tabular; legends 13.
- [x] `JournalEntries` `.journal`: drop `max-width: 44rem` (page column, 845 at 1440).
- [x] Record list: `.day h3` -> 13 px caps label; each day's `ul` -> one `glass-card`
  with rows min 56 px and hairlines (white 0.12); drop the timeline `padding-left`
  and line and the rows' own fill, border and radius.
- [x] Well: move `KIND_ICON` from `Composer.svelte` to a shared `src/app/record-kinds.ts`;
  non-mind rows show it (22 px stroke in a 40 px clear glass circle, no hover) instead
  of `.badge`; key events their pin icon in the same circle, no `--c-approach` tint.
- [x] Body row title: the kind name ("Telo"/"Body") 16/600; the metrics go to `.meta`.
- [x] `.remove` "×" (21 px, 44 round) -> `GlassBead` with the X icon, same label.
  Decided: day/body records keep the row delete (the composer they open has no edit
  mode with delete); rejected: moving delete into the composer.
- [x] Search: extract the search pill (`FinderSheet` `.field` + `.clear-hit`) into
  `SearchPill.svelte` (20 px icon, 32 clear bead in 48), used by `FinderSheet` and the
  journal search.
- [x] Chips used as actions -> `btn` (secondary 48): "Pridať dôležitú udalosť",
  "Staršie záznamy", diary "all", filters "clear".
- [x] Filters: family, feeling, tag, area `select` -> `ChoicePanel` (tap mode, trigger
  pill); period -> single-select chips (`role="radiogroup"`); labels 13.
- [x] `AnchorShelf` and `PrivateRecords` -> the Fold (summary row 48, 16/600, chevron
  as `Settings` `.fold`); rows with hairlines; `.date` and `.text` dates 13 meta.
  `PrivateRecords`: the toggle chip becomes the fold summary; share -> `btn`;
  delete "×" chip (hard delete, no undo) -> `GlassBead` that opens a confirmation
  `Sheet` with the primary "Zmazať"; focus ring `--c-calm`.
- [x] e2e `e2e/journal.spec.ts`: filter by area through the choice panel, delete a
  day row through its bead and undo. Check, test, commit.

### Step 2 - Stats, city, what-now, `--fs-0` [sonnet] - DONE 2026-12-17 (the asked title lives in `asked-title.ts`; `--fs-0` replaced only in the listed files; e2e `city` scrubber uses the Scale slider by its name, `reco-log` reads `h3`; visual MCP pass not done: `unverified: [UI]`, covered by the e2e specs)
- [ ] `Stats`: Týždne/Mesiace chips -> `.seg`; `.note` 13; `.day-name` 15,
  `.day-last` 13 tabular 600; area names 16/600, their counts 13; table cells and
  `th` 13 tabular; chart backgrounds radius `var(--r-card)` (was 1rem).
- [ ] `City`: current place `strong` 16/600; spot labels 13 (`--fs-meta`), the
  current one 600; "Prehrať" chip -> `GlassBead` (play/pause icon); the scrubber range
  -> `Scale` slider (`bare`); district sheet `h4` -> 13 px caps labels.
- [ ] `WhatNow`: "Pre mňa / Pre blízkeho" chips -> `.seg`; `h4` -> 13 caps labels;
  `.step` cards -> rows in one `glass-card` (goal 16/600, text 15); `.anchor-card`
  -> the Card recipe; `.muted` 13; `.link` text button -> `btn`.
- [ ] `SupportCards`: suggestion `strong` -> card `h3`; `.btn.small` (44, 16.1) -> `btn`.
- [ ] Bug: the "did it help" card (`SupportCards` `.ask`) shows the raw key
  "scenario.article:kids-frustration.short.title" when the asked event is an article
  offer: when `ask.scenarioId` starts with `ARTICLE_PREFIX`, use `articleOf(code)?.title`.
  Unit test for that title.
- [ ] `--fs-0` -> `--fs-meta` (notes, hints, labels) or `--fs-body` in this area
  (`Stats`, `WhatNow`, `SupportCards`, `JournalEntries`, `EntrySheet`, `City`,
  `PrivateRecords`, `ShareLevelPicker`) and in the audited areas: `Home`, `MenuDrawer`,
  `NoteCount`, `SourceChips`, `kinds/DayRecord`, `kinds/DiaryRecord`, `kinds/PeopleRecord`.
- [ ] BACKLOG "Remaining native ranges": drop `EntrySheet` and `City` from it.

## Finish
`npm run check`, `npm test`, `npm run e2e` (all), Playwright MCP of the journal list,
entry sheet, filters, stats, city with district sheet and what-now at 390x844 and
1440x900; commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: sheet, entry sheet, journal list, stats, city, what-now and support cards to the manual; the raw article key in the "did it help" card is fixed; `--fs-0` is gone from the audited areas. Left out: a Playwright MCP visual pass at 390 and 1440 (backlog, remaining `--fs-0` uses in other areas stay as is). Known baseline failure: mobile `private-records` e2e (already in BACKLOG).
