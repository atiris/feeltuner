# DS 19 - Design audit 4/6: Body, people, partner and day records

Owner, 2026-12-17: a chain of design plans that check and stabilise the consistency of
the whole app and its design manual, then area by area, each improving the design a
little; each writes a fix plan that runs right after it; the owner reviews the chained
artifact when the queue is done. Spec: `.specify/design-rules.md` (the manual, its
`## Design artifact`), `.specify/liquid-interaction.md`, `.specify/home-and-records.md`.

Depends on: ds-18-audit-journal-stats-city.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- Scope: `#/body`, people records and people management tree, partner and intimate records, day rating, diary sheet, boundary now.
- Start the dev server; walk the scope with the Playwright MCP at 390x844, then
  1440x900, as a real user with fictional data (snapshots as text first; screenshots
  to files, judged by a subagent where several are compared). Compare every screen with
  the manual: component used, states, tokens, spacing, alignment, text sizes, motion.
- Each finding is one of: (a) the page breaks the manual -> fix item; (b) the manual is
  wrong or missing a rule -> improve `design-rules.md` now (WHAT and WHY), and the
  fix plan also lists every already audited area that must follow the new rule
  (audited before: Whole app vs the manual; Home, Misty and `#/new`; Journal, stats and city), never areas not audited yet; (c) a small improvement that
  makes the area clearly better without breaking the manual -> fix item.
- Write `.todo/design-fix-4.md` (sonnet, one or two steps, at most 80 lines, each
  item with route, element, file and the exact change; its own e2e where a flow
  changes; Finish = check, test, e2e, Playwright MCP of the changed screens) and queue
  it in `QUEUE.md` directly after this plan. Nothing found: no fix plan, say so.
- Artifact section "Audit: Body, people, partner and day records": the findings, the chosen
  fix per item and rejected variants where there was a choice, before/after where the fix
  is clear. MCP missing: `[~]` with the reason, one backlog line; never block.
- Defects outside the scope: one backlog line (search first).

### Step 1 - Audit, manual, fix plan, artifact [opus] [design] - DONE 2026-12-17 (session 2 walked partner, intimate, day, diary, #/people, the #/me people tree at 390 and 1440; BoundaryNow and a connected peer card judged from code only: they need a paired peer; the record column cap is the day record's 26rem; record steps may use two short words; no done mark on a step segment; the person-move trigger gets a `bare` ChoicePanel trigger)
Progress (session 1, 2026-12-17): dev server on `127.0.0.1:5173`; seed with
`browser_run_code_unsafe` `filename: .playwright-mcp/seed3.js`, then define `window.m3`
by `browser_evaluate` (body of `.playwright-mcp/m3.js`). Avoid full `browser_snapshot`
of the body page (the choice panel lists ~150 options): measure with `m3`. Screenshots
`.playwright-mcp/a4-body-390.png`, `a4-body-panel-390.png`, `a4-people-390.png`,
`a4-people-add-390.png`, `a4-people-atmo-390.png`. Artifact pattern as ds-18:
`list_files`, add `project/Audit4.dc.html` (pattern `Audit3.dc.html`) and a section
note `audit4` below `audit3` in `project/canvas.json`.
Walked at 390 so far (`#/body`, `#/new/people`):
- Body OK: header, figure labels 13 caps, scales (15/600 name, 13 value), chip groups
  on bands, note textarea r 19, save primary 48, the spot ChoicePanel (title row 16/600
  with close bead, strength Scale, search pill, ring confirm).
- (a) `BodyPage` `.places-head h2` "Miesta" 16.27/700 (`--fs-1`) -> 16/600 row title.
- (a) `BodyPage` place rows `li`: a glass pill per row (r 999, glass 0.09/0.34, gap 8)
  -> Record list look: one `glass-card`, rows min 56 with hairlines; `.place` 15/400
  -> 16/600 title, `.meta` 13 stays; `.drop` own 40 px round remove -> `GlassBead` (X).
- (a) `BodyPage` empty `.hint` dashed border r 24: a look the manual lacks -> plain 13
  meta hint (decide; rejected: a card for an empty state).
- (a) `BodyPage` `.error` `--fs-0` -> 13; focus outlines `--text` -> `--c-calm`
  (also in every kinds/* file and DiaryRecord: `outline 2px var(--text)`).
- Out of scope bug for BACKLOG (search first): the body spot ChoicePanel lists
  "Patrím sem" twice (two concepts share the SK label).
- (a) `PeopleRecord` / `PartnerRecord` step tabs are `.chip.step` 36 px that wrap to two
  rows at 390 and look the same as the group chips under them -> `.seg` track (4 one-word
  segments fit 358: Kto/Ovzdušie/Potreby/Pocity), `done` mark kept as a dot or dropped.
- (a) "Ďalej" `.next` tinted `--c-calm` text and border -> plain secondary `btn`.
- (a) `PeopleRecord` atmosphere: each `Scale` shrinks to its text (211, 208, ... px) and
  is centred, so the four tracks have four lengths -> scales full width (the `.control`
  flex `justify-content: center` + wrap; give the scale wrappers `width: 100%`).
- (a) The record scrolls up under the header band (steps at y 64 when the atmosphere
  step is open): check the composer's top limit for long records.
- `PeopleRecord` add person: input 48 glass pill OK; "Pridať" submit is a chip at 48
  -> `btn` secondary; "+ Pridať človeka" chip that toggles a form: keep (a choice row).
Code read, still to walk and measure (390 then 1440): `PartnerRecord` (`.head` 0.8rem,
same step tabs/next), `IntimateRecord` (Scales + radio chips, check widths as above),
`DayRecord` (`.note-bead` own 32 px button tinted `--c-calm` when it has a note, the
closed area `.chip.closed` digit, anchor `.tag` own pill with a 32 px "×" button,
`.date` GlassBeads with text glyphs ‹ ›), `DiaryRecord` (own `.bead` 44 tinted calm,
mic threat-red when listening, `h2` `--fs-2`, `.error` red, own full-height panel
`ink-1 82%` blur 22 instead of the Sheet recipe), `BoundaryNow` (title `h2` inside a
Sheet without `title` prop, labels `--fs-0`, "Ukončiť" chip as action, `.failed` red;
needs a seeded peer in the `peers` store and `boundaries` on), the people tree in
`Me.svelte` `me-people` fold (group delete and person delete "×" chips, save chips,
rename inputs), `People.svelte` (`h4` `--fs-1`, `h5` `--fs-0`, `.talk` `--fs-0`, `.btn.alarm`
threat-tinted, `.btn.danger` red, DropDot icons inside buttons = colour on a control,
`.status` calm, `.help-msg` red, native checkbox `.check`).
- [x] Walk and compare; findings sorted into fix items and manual changes.
- [x] `design-rules.md` updated (if needed); `design-fix-4.md` written and queued.
- [x] Artifact section published.

## Finish
`git diff --check`; commit with hooks (`docs(design): audit 4 body-people-partner-day`), push, move to
`.todo/.done/`.

## Done - 2026-12-17
Shipped: the audit of #/body, the people, partner, intimate and day records, the diary,
#/people and the #/me people tree at 390x844 and 1440x900; manual rules (States:
Messages, Value track: Width, Segmented tabs: Record steps, Sheet: Writing sheet, Card:
Empty state) and Inventory lines; `design-fix-4.md` queued next; artifact board
`Audit4.dc.html` in section `audit4`.
Left out: the boundary sheet and a connected peer's card were not walked live (judged
from code; design-fix-4 checks them); backlog +1 (P3 duplicate "Patrím sem" label).
