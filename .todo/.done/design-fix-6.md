# Design fix 6 - Articles, talk, park, compass and collection to the manual

From `ds-21-audit-articles-talk-park-compass.md` (2026-12-17). Spec: `.specify/design-rules.md`
(Card: Record list, Empty state, Row actions; Page header: Reading page; Segmented tabs;
Value track; Text input and search pill; Buttons; Messages; Type: question read aloud).
Check every changed screen at 390x844, then 1440x900. Strike the done Inventory lines.
13 px text = `var(--fs-meta)`; focus rings `2px solid var(--c-calm)`; errors are Messages
(13 px, no feeling hue). The only action of a view is `btn primary`.

Depends on: ds-21-audit-articles-talk-park-compass.md

### Step 1 - Articles, talk, compass, collection, sandbox [sonnet]
- [x] `ArticlesPage.svelte` (`#/articles`): own `label.search` with a 16 px span ->
  `SearchPill` (label as its aria label, no visible label); the list -> one `glass-card`,
  rows >= 56 px with hairlines, title 16/600, summary 13 dim (like `Help` topic rows).
  Same change in `Help.svelte` search (own field l.26, a `glass-card` per hit): missed
  by design-fix-5.
- [x] `#/articles/<code>` (Reading page): header line `Články - <title>` / `Articles -
  <title>` in `App.svelte` `placeText` (like the help topic); `<Markdown skipTitle>`;
  `article { max-width: 40rem }`. `Markdown.svelte` `h5` `--fs-0` -> 13 dim.
- [x] `QuestionGame.svelte` (`#/talk`): the mode chips (`aria-pressed`) -> segmented tabs
  (`role="tablist"`, as in `Journal.svelte`); "Prvá otázka"/"Ďalšia" -> `btn primary`;
  the question Inter `var(--fs-title)` weight 500; card padding 16 px.
- [x] `Compass.svelte` (`#/compass`): ten digit chips per value -> `Scale` 0-9 day-rating
  look (name in its header, `marks`), unset until picked; `.note`, `.error` -> 13,
  error as a Message; focus outline -> calm ring; "Uložiť" -> `btn primary`. Update
  `e2e/compass.spec.ts` (it clicks `data-digit`) to the slider: focus, Home, arrows
  (like `rateDay` in `e2e/fixtures.ts`).
- [x] `Collection.svelte` (`#/collection`): section `h3` 16/600 -> 13 caps labels; empty
  lines and `.caption` 15 -> Empty state 13 dim; `.demo` -> 13 dim; shelf fill 0.04 /
  border 0.14 -> the card recipe (ledge lines stay); the picked day's 0.08 fill -> the
  feeling drop's selected ring; blends -> one card, rows with a 52 px well (`DropDot`
  40), name 16/600, meaning and date 13.
- [x] `Composer.svelte` meaning panel (l.776-781, seen in `#/sandbox`): only "Miešať
  ďalej" (`panel-done`) stays primary; "Čo teraz?" and "Vyprázdniť" -> secondary.

### Step 2 - Park and row actions [sonnet]
- [x] `ParkThoughts.svelte` (`#/park`): the thoughts -> one card, rows >= 56 px with
  hairlines, text 15, the return time 13 meta; a tap on a row opens a `Sheet` of that
  thought (title row = the thought) holding "Hotovo" and "Pustiť" as secondary pills
  and "Vráť sa" as chips "Dnes večer" / "Zajtra" / "Vybrať čas" (the time input shows
  under the chips on the last one). The five pills under each thought go away.
- [x] Same file: `.error` -> Message; focus outline -> calm ring; the due `h3` -> 13 caps
  label; "Diktovať" text pill -> `GlassBead` mic, listening = selected (Writing sheet);
  "Odložiť" -> `btn primary`.
- [x] `People.svelte` "pair again" rows (l.546, audited in ds-19): no card per peer;
  rows in one card; the remove pill -> one row bead whose tap opens a confirm sheet
  (secondary "Odstrániť" pill, title names the peer); the inline two-pill confirm goes.
- [x] Update `e2e/parking.spec.ts` to open the thought's sheet before done / let go /
  snooze; `e2e/people*.spec.ts` where they remove a peer.

## Finish
`npm run check`, `npx vitest run` (related), `npm test`, `npm run e2e` (all), `git diff
--check`; Playwright MCP: `#/articles`, an article, `#/help` search, `#/talk`, `#/park`
(sheet open), `#/compass`, `#/collection`, `#/sandbox` meaning, `#/people` at 390 and
1440. Commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: articles/help search pill and one-card lists, reading-page header and `skipTitle`, talk segmented tabs, compass on `Scale`, collection cards and labels, composer meaning buttons, park thoughts as one card with a per-thought sheet, mic bead, People "pair again" rows with a remove sheet. Decisions: the picked collection day uses the solid glass look; the pair-again remove bead is a minus icon. Not visually screenshot-judged, only layout-checked (no overflow at 390/1440). Left out: `e2e/private-records` mobile failure (pre-existing) already in BACKLOG.
