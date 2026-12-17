# DS 20 - Design audit 5/6: Settings, profile, menu and help

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-19-audit-body-people-partner-day.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: `#/settings` sections, Fine-tuning, `#/me`, `#/profiles` chooser, PIN pad, menu drawer contents, `#/help` and topics, first run.
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: Whole app vs the manual; Home, Misty and `#/new`; Journal, stats and city; Body, people, partner and day records), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-5.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Settings, profile, menu and help": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design] (done)
- [x] Walk and compare; findings sorted into fix items and manual changes.
  Progress (session 1, 2026-12-17): a dev server already runs on 5173 (a second one is
  refused by vite's command lock). Helper `.playwright-mcp/audit.mjs` (git-ignored; run
  with `browser_run_code_unsafe` `filename`) lists controls and text by computed look.
  Session 2 walked the rest: `#/profiles`, menu drawer, `#/help` + `#/help/system`, first
  run (fresh isolated context, opened again via `#/me` "Ukázať úvod znova"), 1440 of all
  (`.playwright-mcp/desk5.mjs`); `#/me` and settings shots judged by a sonnet subagent.
  PIN pad judged from code (`PinPad.svelte`; it needs a PIN set). The menu drawer
  matches the manual (48 px rows, 13 caps labels, bead close, solid current row) - no
  item. 1440: every route on the 845 px column, bead and content at x 298 - no item.
  Findings so far (draft kinds):
  - Settings: a feeling `DropDot` as a decorative mark on every section `h3` and fold
    `summary` (`Settings`, `LookSettings`, `InstallSettings`) - (a), the manual forbids it.
  - Settings: `--fs-0` 16.1 hints/labels/`dt dd`/`h4` in `LookSettings`, `DataSettings`,
    `AiSettings`, `RelaySettings`, `ReminderSettings`, `ShareSettings`, `SoundSettings`,
    `StorageSettings` - (a): hints 13, `h4` 16/600; the About `dl` is 13 already.
  - Settings: cards in a card - the AI block, relay "Pripojiť cez server" and "Moje
    úložisko" are own cards inside the fold card - (a); and two toggle-row layouts
    (Menej pohybov: name+hint left, toggle right; Jemný tón: toggle on the name line,
    hint full width below; "Vlastný server" 15/400 label) plus sub-headings of mixed
    size - (b) a "Settings row" rule: inside a fold, each setting is a row with hairlines,
    name 16/600, hint 13 dim under it, the control at the right on the name line.
  - Settings: button labels wrap to two lines in the pill ("Exportovať moje záznamy ako
    čistý JSON", "Dizajnový manuál: každý diel aplikácie...") - (b) Buttons: one-line
    label, longer words go to the hint; (c) shorter labels in both locales.
  - Settings: `RelaySettings` ~l.469 text in `--c-calm`, `AiSettings` progress box tinted
    calm (radius 1.2rem) and bar gradient calm - (a) Messages rule / value track look.
  - `#/me`: fold `summary` 44 px tall, 16.3 px - (a) fold 48, 16/600; `.btn.danger`
    "Odstrániť" red text - (a) plain secondary; group name 12 caps - (a) 13 caps;
    Fine-tuning sub labels `p.label` 15/600 ("Otázky na rozhovor") - (a) 13 caps label;
    the profile colour picks `.drop.pick` have raw concept ids as `aria-label`
    ("threat", "calm") in the SK UI - (a) a11y fix (localised names).
  - Session 2 (subagent, eye estimates; check each in code): fold titles and chevrons
    calm-tinted in `#/me` ("O mne", "Upraviť profil", "Doladenie") - (a) `--text`;
    "Nastaviť PIN" 40 px - (a) 48; "Ako fungujú profily, PIN a hosť" lone link - (a)
    secondary pill; Fine-tuning toggle rows of mixed height without hairlines - the (b)
    Settings row rule covers it; day-area chip "Celkovo" always-on dim - (a) show it as
    meta text, not a fourth chip state; people "Meno" input half width, "Pridať" 40 px
    - (a) full-width input, 48 pill; text-area labels 15/700 ("Od rodiny") - (a) 13 dim;
    text areas show the native resize grip - (a) `resize: none` (b) Text input; a third
    toggle layout "Vlastný server" (13 px label) - Settings row rule; export pill labels
    13/600 - (a) 15/600; "Verzia / Licencia" 12 px - (a) 13; non-fold cards "FeelTuner
    ako aplikácia", "O aplikácii", "Jazyk a pohyb" with tighter padding and no chevron -
    (a) card padding 4 16 16, title row 48.
  - `#/profiles` (`ProfileChooser`): mode Dospelák/Dieťa selected = calm border on a
    `.btn` - (a) single-select chips `role="radiogroup"`, solid selected; `h3` "Režim"
    16.3 (`--fs-1`) - (a) 13 caps section label; `.muted` hint 16.1 - (a) 13; "Pridať
    človeka na stránke profilu" lone text link - (a) secondary pill "Pridať človeka".
  - PIN pad (`PinPad`): keys 4.4rem blobs (inventory), filled slots in `--c-calm`, the
    title an `h3` 16.3 inside the pad, cancel as a "soft" text key, erase a `&#9003;`
    glyph, message 16.1 - (b) new "PIN pad" component: keys = clear glass circles 64 px
    (the one larger round control: thumbs type digits), digits 24 px; slots = 14 px
    white rings filled solid 0.92; sheet title row with the close bead (cancel), erase
    = a key with a 22 px stroke icon; message 13 `role="status"`. Rejected: 48 px beads
    (a 3x4 grid of 48 is hard to hit while typing), calm slots (colour means a feeling).
  - `#/help`: topic cards `.topic.glass-card` 45 px tall with `strong` 15/700 titles -
    (a) one card with 56 px rows and hairlines, 16/600 title (Record list rule); search
    placeholder 16.1 - (a) 15.
  - `#/help/<topic>`: in-page `h3.title` 20.5 px (no token), `h4` 16.3/700; the header
    says only "Pomoc" - (b) "Reading page" rule: the header line carries the topic
    (`Pomoc - Systém emócií`), no in-page title; sub-headings 16/600; at 1440 the text
    runs 845 px (~113 characters) - (c) reading text capped at about 40rem, left on the
    column (the manual already allows it). Scope note: ds-21 audits articles; the rule
    names help topics and leaves articles to ds-21.
  - First run (`FirstRun`): "Preskočiť" plain text button 16.1 - (a) secondary pill;
    "Pokračovať" the only action but secondary - (a) primary; "Kto si?" `h2` 26.5/700 -
    (a) 26/600 like the home question; Dospelák/Dieťa `.choice` cards r 21 (rem) with a
    calm tint and border when picked - (a) `--r-card`, solid selected look; hints and
    the name label 16.1 - (a) 13; name `.pill` and calm `.confirm` drop (inventory) -
    (a) text input + glass bead confirm.
  - Outside scope / not a finding: the menu drawer does not close on Escape when focus
    sits outside it (seen once; check, backlog if real).
- [x] `design-rules.md` updated (if needed); `design-fix-5.md` written and queued.
  Manual (ds-20): Buttons one-line label, Text input no resize grip, Toggle Settings row,
  new PIN pad component, Page header Reading page, Inventory line. Menu Escape outside the
  drawer is real (keydown only on the panel): backlog P3.
- [x] Artifact section published (version 1797529406-df2d, board `Audit5.dc.html`).

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 5 settings-profile-menu-help`), push, move to
`.todo/.done/`.

## Done - 2026-12-17
Walked settings, Fine-tuning and `#/me`, `#/profiles`, the menu drawer, `#/help` and a
topic, and the first run at 390 and 1440. The PIN pad was judged from code. The manual gained
Settings row, PIN pad, Reading page, one-line button labels and text areas without a resize
grip. `design-fix-5.md` is queued, and the artifact board "Audit 5" is added. Backlog: menu
drawer Escape (P3). Left out: nothing.
