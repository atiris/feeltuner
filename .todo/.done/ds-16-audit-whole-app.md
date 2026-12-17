# DS 16 - Design audit 1/6: Whole app vs the manual

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-15-readme.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: every route once (home, `#/new`, journal + tabs, body, people, partner, day, diary, park, compass, collection, articles, talk, settings, profiles, help, `#/design`), looking for cross-cutting breaks: tokens, radii, type scale, header/footer band, widths and left edges, spacing rhythm, focus rings, hover, empty and error states. Small visual defects the owner noticed earlier (underlined tabs, misaligned back bead) are the kind to hunt.
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: none yet), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-1.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Whole app vs the manual": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design]
- [x] Walk and compare; findings sorted into fix items and manual changes (2026-12-17,
  Playwright MCP over the running dev server 5173, every route at 390x844 and 1440x900,
  computed styles collected per route; scripts `.playwright-mcp/audit.js`,
  `audit-desk.js`, git-ignored). `sandbox` and `lab` are dev routes, not audited.
  Findings (a = page breaks the manual, b = manual change, c = improvement):
  - a, type: text that inherits the root size renders at 16.14-16.27 px (`--fs-1` is
    fluid on `html`), so hints, intros, `p.muted`, `dt/dd`, `label.field`, journal
    `span.meta`, city/park `p.note` are larger than body 15 and than the 13 px meta
    they mean (me, settings, profiles, help, articles, collection, park, talk, people).
    Also off scale: home drop names 14.12, composer names 12.5, Misty `p.say` 14.5,
    `p.tag` 12.1, `design` `p.hint` 12.9, collection `button.day` 13.33 (no
    `font: inherit`).
  - b, type: the manual names no root/body size and no class for hint/meta text: add
    "body text inherits 15 (`--fs-body`); hint, meta, note = 13 (`--fs-meta`)" and that
    rem radii follow the fluid root (1.2rem = 19.4, 0.8rem = 12.9 at 390).
  - a, radii off the token set: journal `button.row` 1.1rem (17.75), collection
    `ul.shelf` 1.2rem and `button.day` 0.8rem, profiles `button.who` 1.2rem (cards = 20).
  - a, toggle: `LiquidToggle` still the old recipe (fill 0.07, border 0.22, "on" a calm
    tint, 44 px tall) on me and settings; manual: 52x32 track, on = solid white 0.92 with
    an ink knob - the manual names ds-16 for this replacement.
  - a, selected: profile kind `Dospelák`/`Dieťa` (`button.btn` on me and profiles) marks
    the pick with a calm border, not the solid selected look; should be a single-select
    chip group (`role="radiogroup"`).
  - a, chips: articles tag filter uses `button.btn.small` 48 px pills as chips (should be
    40 px chips, single-select, solid when picked); journal `Filtre` chip is 48 px tall
    (chip = 40); talk `button.btn` "Prvá otázka" is 44 px (button = 48).
  - a, i18n defect: articles tag chips show raw keys (`articles.tag.communication`,
    `articles.tag.conflict`, ...) - missing locale strings; fix in the same fix plan.
  - a, underlined text buttons outside prose: me `button.welcome` "Ukázať úvod znova",
    settings/stats `a.help` "Pomoc" (44 px text link), settings "Dizajnový manuál" link,
    collection "Svetlá v tvojom meste" heading link; -> secondary pills (or prose links
    where they sit inside a sentence).
  - a, touch target: me family colour picks `button.drop.pick` are 26 px (min 44).
  - a, native selects: me "Presunúť do skupiny" / "Skupina" are `<select>` -> choice
    panel trigger (choice from many, manual Choice panel).
  - a, home `button.body-entry` own pill (border 0.5, 44 px): already in Inventory.
  - a, desktop widths: the content column is 845 px on most pages, 774 on articles,
    talk, help, 704 on people, 686 on home, 672 on `design` starting at x 384 while its
    header starts at 298; on journal/city and body the header bead jumps to x 18 (full
    width page) while every other page puts it at 298 -> one page width token and the
    header always on the same column.
  - b, page width: the manual has no rule for the content column; add one width (845,
    `--page-w`) for every page, full-bleed pages (city, body figure) keep the header and
    text on that column, only the picture spans the screen.
  - ok: header bead 16/12 and title aligned at 390 on every route; title 24 at 1440 and
    22.6 at 390 (the allowed scale-down); left edge 16 at 390 everywhere except `design`
    (32); dock symmetric on every page.
- [x] `design-rules.md` updated (if needed); `design-fix-1.md` written and queued.
  Manual: Tokens got the body/meta type rule, radii only from tokens (rem drifts with
  the fluid root) and the page column `--page-w`; Page header sits on it; Inventory
  lists the new breaks. Decisions: the type fix is at the root (`body` 15, `html`
  keeps the fluid rem base) rather than per page; the profile hue picks become feeling
  drops (they show a colour = a feeling family); `HelpLink` becomes the 32 px clear
  bead, not a 48 px bead next to a heading; `ds-17` now depends on `design-fix-1` so
  the area audits see the fixed app; journal filter `<select>`s left to ds-18.
- [x] Artifact section published (artboard `Audit1.dc.html`, section "Audit: Whole app vs the manual (ds-16)", version 1797523106-6f9d).

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 1 whole-app`), push, move to
`.todo/.done/`.

## Done - 2026-12-17

Shipped: the walk findings (step 1), two manual rules in `design-rules.md` (type: body 15 and meta 13, radii only from tokens; the page column `--page-w`) with new Inventory lines, the fix plan `design-fix-1.md` queued right after this one (ds-17 now depends on it), and the artifact section with findings, chosen fixes, rejected variants and before/after. Left out: the journal filter native selects go to ds-18 (its area); nothing new for the backlog.
