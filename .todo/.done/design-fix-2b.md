# Design fix 2b - Composer, after-log, toast and reward vs the manual

Written by `ds-17-audit-home-misty-new.md` (2026-12-17) from its walk of `#/new`, the
home after-log, the save toast and a code read of the reward moment at 390x844 and
1440x900. Spec: `.specify/design-rules.md` (Footer band: Talk position; Sheet; Toast;
Buttons; Feeling drop: composer exception), `.specify/liquid-interaction.md`
(Composer). The artifact section "Audit: Home, Misty and `#/new`" shows the findings.

Depends on: design-fix-2.md

## Decisions
- Talk position from the bottom up (manual): back/cancel/confirm on Misty's home row
  line, record types above, Misty above them, choices above him; the picker gains rows.
  Rejected: Misty at 58 % (actions mid-screen, 190 px empty below at 390 and 1440).
- The composer's marked pool keeps growing with its strength (manual exception): no
  change to `MARKED_R`.
- Home save + after-log: no toast; the after-log's top line says "Zapísané: <name>"
  with a secondary undo pill (manual Toast). Rejected: toast above the sheet (no room
  at 390), the sheet shortened while the toast shows (it resizes after 5 s).
- Reward moment: sheet recipe just under the header band. Rejected: a Misty bubble
  above his row (it collides with the save confirmation).

### Step 1 - Composer talk position [sonnet]
Done 2026-12-17: `MISTY_AT` removed (Misty sits above the type rows); search bead margin uses a 768 px column constant (`--page-w`); not looked at with the Playwright MCP, left to the Finish pass.
- [x] `src/app/composer-math.ts`: `EDGE` = `TARGET/2 + 4` assumes a 44 px target, the
  search bead is 48 (x 340-388 at 390, 2 px from the edge; x 1030 at 1440, off the
  column) -> the search slot's right edge keeps 16 px to the page column's right edge
  (`--page-w`, on a phone the screen edge), the mixer's right end follows it.
- [x] Same file: lay out bottom-up - the action row (back, cancel, confirm) centred on
  the y of Misty's home row (`--dock-top` / `DOCK_MARGIN` in `dock-math.ts`), the record
  type row(s) one `TARGET + KIND_LABEL + AIR` above, Misty's talk centre above them, the
  picker rows fill from his bubble up to the mixer strip. Update
  `composer-math.test.ts` (positions at 390x844 and 1440x900: action row centre equals
  the home row centre, nothing below it, search bead 16 px from the edge).
- [x] `e2e/composer.spec.ts`: the confirm bead sits in the lower 15 % of the viewport.

### Step 2 - After-log, toast, reward [sonnet]
Done 2026-12-17: the after-log has no toast (`Logged.undo` + `noToast`); its "saved" line is `role="status"` so the specs reading the status keep working; the sheet hugs its content (max-height, not a fixed top). Kid sheet needs no change; not looked at with the Playwright MCP, left to the Finish pass.
- [x] `src/app/HomeDrops.svelte` `.after` (ink 70 %, radius 1.25rem, no border, 574 px
  tall, ran 105 px under the screen at 390, 177 at 1440): the sheet recipe docked above
  Misty's row (`bottom: calc(var(--dock-top) + 8px + var(--safe-bottom))`, top limit the
  header band, 36rem wide centred from 900 px); the body figure flexes (min about
  220 px), the action always visible at its bottom.
- [x] `src/app/quick-log.ts`: a save that opens the after-log does not raise the toast;
  `AfterLog.svelte` top line shows "Zapísané: <name>" (`--fs-meta`) and a secondary
  `.btn` undo running the same undo. EN/SK keys reuse the toast's strings.
- [x] `BodyAfter`, `AreaAfter`, `ShareAfter`: h3 `--fs-1` -> `--fs-row`; `BodyMap` hint
  -> `--fs-meta`; `.done` solid 44 chip override -> `.btn` 48, secondary while it says
  "Preskočiť", `.btn primary` once "Hotovo".
- [x] `src/app/Toast.svelte`: `left: 50%` + translate halves its width (wrapped
  "Zapísané: Radosť" in two lines) -> `width: max-content; max-width: calc(100vw - 32px)`
  centred with `inset-inline: 0; margin-inline: auto`; ink 85 % -> `--sheet-fill`,
  border white 0.22, blur 18; undo -> `.btn` secondary.
- [x] `src/app/RewardMoment.svelte`: top `0.8rem` (over the header) -> `var(--header-h)
  + var(--safe-top)`; ink 80 % -> sheet recipe; `.blend` `--fs-0` -> `--fs-meta`.
- [x] Kid sheet (`KidLog`): follows `Sheet`; its labels -> `--fs-meta` with the
  Inventory "Own cards" `KidLog` line, no own change here.
- [x] Strike in `## Inventory`: `HomeDrops` `.after`, `Composer` panel (if the layout
  change removed it), `Toast` (Toasts, Own pills), `RewardMoment`.

## Done - 2026-12-17
Steps 1 and 2 shipped; checked with the Playwright MCP at 390x844 and 1440x900 (after-log fits above Misty's row, action visible, no toast). Left out: nothing.

## Finish
`npm run check`, `npx vitest run src/app/composer-math.test.ts` and related, `npm test`,
e2e `composer.spec.ts`, `new-route.spec.ts`, `composer-search.spec.ts`, `home.spec.ts`,
`body.spec.ts`, `rewards.spec.ts`, `talk.spec.ts`, `git diff --check`; Playwright MCP of
`#/new` (pick, pour, record types), a home save with the after-log and a reward at
390x844 and 1440x900. Commit `fix(design): composer, after-log and toast to the
manual`, push, move to `.todo/.done/`.
