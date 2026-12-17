# DS 17 - Design audit 2/6: Home, Misty and `#/new`

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: design-fix-1.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: home (drops, family animations, body entry, desired line, children drops), Misty's row and footer band, finder search and filter sheets, menu drawer, the composer on `#/new` (talk position, picker, mixer, record type row, after-log, reward).
- Folded from the backlog (ds-01): Misty on home is still about 108 px, the manual says
  80 (`gfx.params.radius`); the finder sheet uses radius 1.4rem, ink 82%, blur 14
  against the manual's sheet recipe (`src/app/FinderSheet.svelte:110`).
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: Whole app vs the manual), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-2.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Home, Misty and `#/new`": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design]
Progress (session 1, 2026-12-17): home, filter sheet, search sheet and menu drawer were walked
at 390x844 (dev server `npx vite --host 127.0.0.1 --port 5199`, first-run skipped,
`.playwright-mcp/measure.js` dumps computed styles; screenshots `.playwright-mcp/a2-*.png`).
Findings so far (a/b/c as in Decisions):
- Misty on home: visually about 80 px now (`DROP_DEFAULTS.radius` 40, hit area 88); the
  14 px room to the filter bead holds. The backlog's 108 px no longer applies: no item.
- (a) `HomeDrops` `.body-entry` "Telesné prejavy": own pill 44 tall, transparent, border
  0.5, font 15.13 -> secondary `.btn` (48, glass recipe, `--fs-body`).
- (c) Home cluster sits at y 99-412 of 844, the lower half is empty above Misty's row:
  centre the stack (children drops, cluster, body entry, desired line) vertically in the
  free area between header and row (thumb-first); keep sheets docking above the row.
- (a) `FinderSheet` `.sheet`: radius 1.4rem (22.6), ink 82%, blur 14, border 0.34 ->
  sheet recipe (`--r-sheet`, `--sheet-fill`, border 0.22, blur 18); `.count` 13.7 px
  and `.hint` 12.9 px (rem) -> `--fs-meta`; `.clear` underlined 13.7 text -> a 40 px
  chip (`.chip`, secondary look).
- (a) Search sheet: no search icon, no clear bead (the browser's own `type=search` x
  shows), input 44 in a 58 dark pill -> the manual's search pill (48, glass, 20 px icon
  left, 32 px clear bead in a 48 hit area, hide the native cancel button). Empty-state
  text sits at the top-left of home -> centred with the composition, 13 meta.
- (a) `FinderDrops` names 13.1 px and family 11.1 px (rem, below the 12 minimum) ->
  `--fs-meta` / `--fs-label`.
- (a) `MenuDrawer`: radius 1.6rem (25.8), ink 80%, blur 22 saturate 1.4 -> sheet recipe;
  `.close` own 44 px -> `GlassBead`; "Zmeniť profil" chip 36 tall, 16.1 px, fill 0.06
  border 0.22 -> `.chip` 40; profile name 20.5/650 -> `--fs-row`/600; section `h3`
  16.1 px dim -> 13 px caps section label; `.item` rows 44 tall radius 14.5 -> 48
  (`--tap`), 999px like `ChoicePanel` `.row`.
- Open question for the rest of the walk: `MenuDrawer` item icons are 23 px feeling-hue
  teardrops per section (colour on a control, Feeling drop "never as a control icon").
  Decide: (a) neutral 22 px stroke icons, or (b) manual exception for menu section marks.
- Out of design scope -> backlog: finder search does not match a word prefix ("smut"
  finds nothing, "smutok" finds Smútok).
Rest of the walk: `#/new` composer (talk position, picker, mixer, record type row,
after-log, reward), children drops and the desired line (need fictional data), then
everything again at 1440x900.
- [ ] Walk and compare; findings sorted into fix items and manual changes.
- [ ] `design-rules.md` updated (if needed); `design-fix-2.md` written and queued.
- [ ] Artifact section published.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 2 home-misty-new`), push, move to
`.todo/.done/`.
