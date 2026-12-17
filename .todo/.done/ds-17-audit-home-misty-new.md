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
Progress (session 2, 2026-12-17): `#/new`, the home after-log, toast, children chips,
desired line and the kid sheet walked at 390x844 (the dev server already ran on
`127.0.0.1:5173`; fictional kids Ema and Tobi seeded through `/src/data/profiles.ts` in
the page; screenshots `.playwright-mcp/a2-new*.png`, `a2-after*.png`, `a2-home-*.png`,
`a2-kidlog-390.png`). Findings:
- (a) Composer "Nájsť pocit" bead at x 340-388, 2 px from the right edge:
  `composer-math.ts` `EDGE` = `TARGET/2 + 4` assumes a 44 px target, the bead is 48 ->
  the search slot (and the mixer's right end) keeps 16 px to the edge like the header bead.
- (c) Composer leaves y 654-844 empty under back/cancel/confirm (Misty at 58 %): lay the
  talk position out from the bottom up - the back/cancel/confirm row where Misty's home row
  sits (safe bottom), the record types above it, Misty above them; the picker gains rows.
  Update the 58 % sentence in `liquid-interaction.md`. Rejected: keep 58 % (actions sit
  mid-screen, away from the thumb, and Misty jumps further than needed).
- (b) Composer marked drop grows with its strength (`Composer.svelte` "the marked one
  grows with its strength", up to `MARKED_R` 26) while the manual says a picked drop never
  changes size: manual exception - in the composer the marked pool's size is its poured
  strength (a liquid amount set by dragging), the only size that means anything; every
  other picked drop keeps the ring-only rule.
- (a) `HomeDrops` pick: `.chosen` scale 1.12, `.aside` scale 0.72 + translate (labels
  shrink to about 9 px) -> chosen keeps the 2 px white ring, the rest only fade (0.55),
  nothing scales or moves (Inventory "Choices that resize on pick").
- (a) Home after-log `.after` panel: ink 70 %, radius 1.25rem, no border, 574 px tall at
  y 375-949, so it runs 105 px under the screen and "Preskočiť" (y 889) and the figure's
  chips sit under Misty's row -> sheet recipe panel docked above Misty's row
  (`--dock-top`), max height the free area, the body figure flexes (min about 220), the
  action always visible at its bottom.
- (a) `BodyAfter` / `AreaAfter` / `ShareAfter`: h3 `--fs-1` (16.27) -> `--fs-row`;
  `BodyMap` hint 16.14 -> `--fs-meta`; the "Preskočiť/Hotovo" button is a solid 44 pill
  (`.done`, `.chip` override) -> `.btn` 48: secondary while it says "Preskočiť",
  `.btn primary` once it says "Hotovo".
- (a) `Toast`: wraps "Zapísané: Radosť" in two lines (`left: 50%` + translate halves the
  width it may take) -> `width: max-content` within `max-width`; sheet recipe
  (`--sheet-fill`, border 0.22, blur 18) instead of ink 85 %; the undo button -> `.btn`
  secondary (Inventory "Toasts", "Own pills").
- (a) `RewardMoment` (code read; not triggered live): over the page header at top 0.8rem,
  ink 80 %, blend line `--fs-0` 16 -> sheet recipe, top just under the header band,
  blend line `--fs-meta`. Rejected: a Misty bubble above his row (it would collide with
  the toast the same save raises).
- (a) `Home` `.who-row` (me + "Za deti" + kids chips) starts at the left edge x 16 while
  home is one centred composition -> centre it; `.for` `--fs-0` 16.14 -> `--fs-meta`.
- (b) Person chips carry a coloured profile drop (`hsl(var(--hue) ...)`) against
  "colour means a feeling, never a control": manual exception - a person chip may show the
  person's own 20 px profile drop (identity, not a control state); no other chip has colour.
- Kid sheet (`KidLog` via `Sheet`): face cards and `Sheet` itself are already Inventory
  items (whole-app audit) -> listed in the fix plan only as "follows `Sheet`"; labels
  16.14 -> `--fs-meta` belongs to the same Inventory line.
- Desired line "smerom k pokoju" 13 dim centred: matches the manual. Composer drops 44
  hit / 32-38 pools, labels 12, record type beads 48 with 12 labels, back/cancel/confirm
  beads: match.
Rest: the MenuDrawer icon decision ((a) neutral stroke icons recommended: colour means
a feeling), everything again at 1440x900, then `design-rules.md`, `design-fix-2.md`
(more than 80 lines of items -> split into two fix plans) and the artifact section
(it is made from a type: `list_files` first, edit its own file).
Progress (session 3, 2026-12-17): 1440x900 walk (screenshots `a2-*-1440.png`) confirmed
the home and composer layout findings and added: the finder filter/search sheets span
1419 px and the filter sheet scrolls at 378 px with room above (-> manual Sheet: 36rem
centred from 900 px, docked sheets grow to the header); the finder grid sits left on the
column; the composer search bead floats at x 1030 off the column; the after-log runs
177 px under the screen and the save toast covers it (-> manual Toast: a save that opens
a follow-up sheet carries the confirmation and undo in its top line, no toast). Menu
icons decided: remove the hue marks, text rows under caps labels (neutral icons
rejected: twenty icons with no gain). Items exceeded 80 lines: two fix plans,
`design-fix-2.md` (home, finder, menu) and `design-fix-2b.md` (composer, after-log,
toast, reward). Artifact: new artboard `project/Audit2.dc.html` + section in the chain.
- [x] Walk and compare; findings sorted into fix items and manual changes.
- [x] `design-rules.md` updated (if needed); `design-fix-2.md` written and queued.
- [x] Artifact section published.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 2 home-misty-new`), push, move to
`.todo/.done/`.

## Done - 2026-12-17
Shipped: the audit of home, Misty's row, finder sheets, menu drawer, `#/new`, the home
after-log, toast and reward at 390x844 and 1440x900; `design-rules.md` gained the home
stack, composer pool exception, person chip, sheet width/docking, drawer, toast and talk
position rules (`liquid-interaction.md` 58 % sentence replaced); fix plans
`design-fix-2.md` and `design-fix-2b.md` queued; artifact section "Audit: Home, Misty and
`#/new`" (Audit2 artboard). Left out: finder prefix search (already in the backlog);
`RewardMoment` judged from code only (not triggered live), the fix plan's Finish walks it.
