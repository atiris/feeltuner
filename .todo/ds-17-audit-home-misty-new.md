# DS 17 - Design audit 2/6: Home, Misty and `#/new`

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-16-audit-whole-app.md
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
- [ ] Walk and compare; findings sorted into fix items and manual changes.
- [ ] `design-rules.md` updated (if needed); `design-fix-2.md` written and queued.
- [ ] Artifact section published.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 2 home-misty-new`), push, move to
`.todo/.done/`.
