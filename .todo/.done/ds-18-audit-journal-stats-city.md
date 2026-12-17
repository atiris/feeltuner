# DS 18 - Design audit 3/6: Journal, stats and city

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-17-audit-home-misty-new.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: `#/journal` entries (cards per record kind, private list, search, anchors shelf), stats, city tab, entry sheet, what-now and support cards.
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: Whole app vs the manual; Home, Misty and `#/new`), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-3.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Journal, stats and city": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design]
Progress (session 1, 2026-12-17): the dev server already ran on `127.0.0.1:5173`;
`.playwright-mcp/seed3.js` (run with `browser_run_code_unsafe` `filename`) skips the
first run and seeds 90 days of fictional mind records (storm -> lowlands -> harbor),
five day ratings with an anchor, wins and gratitude, and one body record. Computed
styles: define `window.m3` by `browser_evaluate` as in `.playwright-mcp/m3.js` (the
run-code sandbox has no `require`). Screenshot `.playwright-mcp/a3-journal-390.png`.
The artifact is made from a type: `list_files`, then edit/add `project/Audit3.dc.html`
and `project/canvas.json` (pattern: `project/Audit2.dc.html`, a findings table, a
section note `audit3` below `audit2` at y 12380). Journal entries at 390x844 so far:
- Tabs (`.seg`), tab thumb, search field 48 and the filter chip 40 match the manual.
- (a) `JournalEntries` `.day h3` dates 16.14 px (`--fs-0`) dim -> 13 px caps section label.
- (a) `.journal` `max-width: 44rem` -> the page column (`--page-w`), no own column.
- (a) The timeline `ul` has `padding-left 0.6rem` + a 1 px line, so rows start at x 27,
  11 px off the column's left edge; rows are own cards (glass 0.09, no border, radius 20,
  rem padding 6.5/9.7) -> decide: one `Card` per day with 48+ px rows and hairline
  separators (manual Card: "a list inside a card uses rows with hairline separators"),
  the date as the caps label above it; rejected: a glass row per record (Inventory "Own cards").
- (a) `.remove` "x" glyph 21 px, own 44 px round button, only on day/body rows (mind rows
  have none) -> check whether the opened day/body record offers delete; if so remove the
  row x (one place to delete), else a `GlassBead` 48.
- (a) "Pridať dôležitú udalosť" is a 40 px chip used as an action -> `.btn` secondary 48.
- (a) Search field has no search icon and no clear bead -> the manual's search pill.
- (a/c) Day and body rows show an outlined text badge "Deň" / "Telo" (`.badge`,
  16.14 px, border 0.34) in the 52 px well where mind rows show a drop: a badge look the
  manual lacks -> decide: a neutral 22 px stroke icon in a glass bead look (not a
  control: no hover) or the record-type bead icon the composer uses (preferred: same icon
  as `#/new`'s record type row, learned once).
- The body row's title is the metrics line (bold, wraps to two lines) -> title "Telo"
  / "Body" 15/600, the metrics as the 13 meta line.
Rest: anchors shelf (`AnchorShelf`, summary 44 tall), private list (`PrivateRecords`),
search/filters open, entry sheet (`EntrySheet`), stats tab, city tab (district sheet),
what-now (`WhatNow`) and support cards (`SupportCards`), then all at 1440x900; then
`design-rules.md`, `design-fix-3.md` (split in two if over 80 lines) and the artifact.
Session 2 (2026-12-17): walked the rest at 390x844 and 1440x900 (screenshots
`.playwright-mcp/a3-stats-390.png`, `a3-city-390.png`, `a3-whatnow-390.png`,
`a3-whatnow-1440.png`). Every fix item, with route, file and decision, is in
`.todo/design-fix-3.md`; what the walk measured beyond the list above:
- Anchors shelf: summary 15/400 without chevron, rows without hairlines, dates 16.14.
  Private list: a chip as toggle, "×" chip deletes at once with no undo (hard delete).
- Filters: five native `select`s, labels 16.14. Entry sheet: `Sheet` itself off the
  manual (radius 25.8, ink 0.88, blur 22), no primary, "Zavrieť" last after 1100 px,
  native range, red delete, labels/legends/hints 16.14. Day rows open `#/new/day`
  (no delete there); body rows do not open at all.
- Stats: range chips not `.seg`; notes, day names, area lines and the table 16.14;
  chart radius 16.14. City: label sizes 16.14/16.27, "Prehrať" chip, native scrubber,
  district `h4` 16.14/700, "Zavrieť". What-now: chip tabs, `h4` 16.14, `.step` and
  `.anchor-card` own cards, `.btn.small` 44, and a raw i18n key in the "did it help"
  card ("scenario.article:kids-frustration.short.title") - a bug, in the fix plan.
- Root cause of most 16.14 px text: `--fs-0` (1rem) used as a small size in ~40 files.
- Manual (b), done: `--fs-0` is no text size; the help mark 32-in-44; Card Fold and
  Record list; Sheet title row with the close bead, labels 13, no red delete; native
  selects in the Inventory. Rejected variants are recorded in the manual and the fix plan.
- Desktop: list column 774 of the 845 page column; sheets 634 wide and centred, OK.
- [x] Walk and compare; findings sorted into fix items and manual changes.
- [x] `design-rules.md` updated; `design-fix-3.md` written and queued.
- [x] Artifact section published (session 3, version 1797526019-cf95): `project/Audit3.dc.html` (pattern `Audit2.dc.html`),
  a findings table from the bullets above and `design-fix-3.md` (chosen fix, rejected
  variants, before/after for the record list, the sheet title row and the fold), a
  section note `audit3` below `audit2` at y 12380 in `project/canvas.json`.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 3 journal-stats-city`), push, move to
`.todo/.done/`.

## Done - 2026-12-17
Shipped: the audit of journal entries, entry sheet, filters, anchors shelf, private list,
stats, city, what-now and support cards at 390x844 and 1440x900; manual rules (`--fs-0`
is no text size, Fold, Record list, Sheet title row, native selects in the Inventory);
`design-fix-3.md` queued next; artifact board `Audit3.dc.html` in section `audit3`.
Left out: nothing new for the backlog (native ranges were already listed there).
