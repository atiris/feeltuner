# DS 21 - Design audit 6/6: Articles, conversations, park, compass and collection

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-20-audit-settings-profile-menu-help.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: `#/articles` library and reading page, `#/talk` both modes, `#/park` thoughts, `#/compass` values, `#/collection`, sandbox.
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: Whole app vs the manual; Home, Misty and `#/new`; Journal, stats and city; Body, people, partner and day records; Settings, profile, menu and help), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-6.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Articles, conversations, park, compass and collection": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design] - done 2026-12-17
- [x] Walk and compare; findings sorted into fix items and manual changes.
  Progress (session 1, 2026-12-17): dev server already on 5173; helper
  `.playwright-mcp/audit.mjs` (run with `browser_run_code_unsafe` `filename`). The MCP
  context starts at the first run: skip it; compass needs `#/me` "kompas" switch + three
  values (see `e2e/compass.spec.ts`). Walked at 390: articles library + an article, talk
  (both modes), park (2 thoughts, time picker open), compass, collection (empty only).
  Screenshots `.playwright-mcp/a6-*-390.png`. Open: collection with records (shelf,
  blends, lights; seed via the composer, `e2e/fixtures.ts` `pourFeeling`), sandbox, all
  routes at 1440 (article text width vs Reading page 40rem). Draft findings:
  - Articles library (`ArticlesPage`): own search field, label span 16.1 (`--fs-0`) above
    it, no icon / clear bead - (a) the search pill (`SearchPill.svelte`), no label;
    a `glass-card` per article, `strong` 15/700 - (a) one card, 56 px rows with
    hairlines, title 16/600, summary 13 dim (Record list; like help in design-fix-5).
    Tag chips (9, radiogroup, "Všetko" solid) match Chips - no item.
  - Article (`#/articles/<code>`): header says only "Články", in-page `h3.title` 20.5
    (`--fs-2`) - (a) Reading page rule now covers articles: header "Články - <title>"
    (`placeText` in `App.svelte`, like the help topic), `Markdown skipTitle`, text at most
    40rem; `Markdown` `h5` uses `--fs-0` - (a) 13 dim. Manual: drop "(ds-21 decides the
    articles)" from Reading page.
  - Talk (`QuestionGame`): mode Rodinná hra/Partner as `aria-pressed` chips - (a)
    segmented tabs; "Prvá otázka"/"Ďalšia" the only action but secondary - (a) primary;
    question `--fs-2` 20.5/400 - (a) 24 (`--fs-title`) weight 500, Inter: read aloud
    across a table (rejected 16 row title: too small at arm's length); card padding
    16/17.7 rem - (a) 16 px; "Pre: Ja" meta fine.
  - Park (`ParkThoughts`): `.error` in `--c-threat` - (a) Messages; focus outline
    `--text` - (a) calm ring; `h3` `--fs-1` "due" heading - (a) 13 caps label;
    "Diktovať" text pill - (a) glass bead mic, listening = selected (Writing sheet);
    "Odložiť" the only action, secondary - (a) primary; a `glass-card` per thought with
    five 44 px pills at 13 px (200-306 px per thought at 390) - (b) new rule "Row
    actions": a list row carries at most one row-action bead; more actions open a sheet
    of that row (Hotovo / Pustiť secondary pills, "Vráť sa" chips Dnes večer / Zajtra /
    Vybrať čas + the time input); rows in one card with hairlines, text 15, return time
    13 meta. Rejected: keep the pills smaller (under 48, breaks Thumb first). Flow
    changes -> `e2e/parking.spec.ts` update.
  - Compass (`Compass`): ten digit chips 44 px wrapping to two rows per value - (a) the
    day-rating value track (`Scale.svelte`, 0-9), name 15/600 in its header; `.note`
    and `.error` `--fs-0`, error `--c-threat` - (a) 13, Messages; focus outline `--text`
    - (a); "Uložiť" the only action, secondary - (a) primary. `e2e/compass.spec.ts`
    clicks `data-digit`: update to the slider (`rateDay`-like).
  - Collection (`Collection`): section `h3` 16/600 on the page without a card - (a)
    13 caps section labels; empty lines 15 dim - (a) Empty state 13; `.demo` calm
    `--fs-0` - (a) 13 dim; shelf fill 0.04 / border 0.14 - (a) card recipe (ledge lines
    stay); picked day = background 0.08 - (a) the feeling drop ring; a `glass-card` per
    blend, `small` without size - (a) one card, rows with a 52 px well (DropDot 40),
    16/600 name, 13 meaning and date. `Jar` (kid home) is out of scope.
- [x] `design-rules.md` updated (if needed); `design-fix-6.md` written and queued.
  Session 2: walked the collection with records (four single-feeling entries; blends
  judged from code: a second pour in one entry needs the context ring left), the
  sandbox meaning panel (three primaries -> one) and all routes at 1440 (one 845 px
  column everywhere; the article text 845 px wide). Manual: Row actions (People "pair
  again" rows follow it, Profiles' hue and mode are a form, not row actions), the
  question read aloud (Inter 24/500), Reading page names articles, an Inventory line.
  The help search's own field (missed by design-fix-5) rides along in design-fix-6.
- [x] Artifact section published (`project/Audit6.dc.html`, version 1797546421-0969).

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 6 articles-talk-park-compass`), push, move to
`.todo/.done/`.

## Done - 2026-12-17

Shipped: the audit of articles, talk, park, compass, collection and the sandbox at 390
and 1440; `design-rules.md` gained Row actions and the question read aloud, the Reading
page covers articles; `design-fix-6.md` (two sonnet steps) queued next; artifact
section "Audit 6". Left out: blends seen live (judged from code), the kid `Jar` (out of
scope). Nothing new for the backlog.
