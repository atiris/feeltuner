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

### Step 1 - Audit, manual, fix plan, artifact [opus] [design]
- [ ] Walk and compare; findings sorted into fix items and manual changes.
  Progress (session 1, 2026-12-17): a dev server already runs on 5173 (a second one is
  refused by vite's command lock). Helper `.playwright-mcp/audit.mjs` (git-ignored; run
  with `browser_run_code_unsafe` `filename`) lists controls and text by computed look.
  Walked at 390: `#/settings` (folds closed and all open), `#/me` measured (folds open;
  screenshots `.playwright-mcp/a5-me-0..4.png` taken, not yet judged). Still to walk:
  judge the `#/me` shots, `#/profiles` chooser, PIN pad, menu drawer, `#/help` + a topic,
  first run (fresh context), then 1440 of each.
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
- [ ] `design-rules.md` updated (if needed); `design-fix-5.md` written and queued.
- [ ] Artifact section published.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 5 settings-profile-menu-help`), push, move to
`.todo/.done/`.
