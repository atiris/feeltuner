# 80 - The queue runs plans side by side (3 slots)

The owner (2026-12-16): development must speed up, 3 plans at once, one checkpoint after
several plans (default window 0-5) instead of full checks after each, and the runner must
not get stuck. Design may move ahead of the queue. Already done (2fc40c2): the locale
merge driver (`.gitattributes`, `scripts/merge-locale.mjs`, registered in the repo's git
config), `.todo/slot-setup.ps1` (node_modules junction), `node_modules` ignore without
the slash so the junction stays untracked. Run this in a normal session, not by the
runner: it edits plan headers and QUEUE.md while the runner works on 55.

## Steps

### Step 1 - Headers, mode lines, queue order [opus]
- [x] Runner facts (dev-workflow `run-queue.ps1`, `Get-PlanHeader`/`Get-SlotPlans`): only
      the header lines above the first `##` count; `Touches:` is read from its own line
      only and split on commas and spaces, every token is a path prefix, so a word like
      `new`, `tests` or `(+` overlaps every other plan that has it. A plan whose Touches
      overlap an earlier open plan in QUEUE.md waits; a plan without `Parallel: yes` +
      `Touches:` is a barrier that runs alone. A plan must be committed as it is.
- [x] Every open plan except 55 (running in the main checkout) and 93 (touches every page:
      stays a barrier, last): one line `Touches:` with backticked paths only, comma
      separated, no words or parentheses; the old prose moves to a `Touch notes:` line;
      add `Parallel: yes`. Vague words become paths: backup -> `src/data/backup.ts`,
      routes -> `src/app/routes.ts`, settings -> the settings files the plan names, e2e ->
      the plan's own `e2e/<name>.spec.ts`, never `e2e/` alone. Leave the locale catalogs
      OUT of Touches (the merge driver merges them key by key); keep `src/content/model.json`.
- [x] Hidden shared files go IN: `src/data/db.ts` for every plan that changes a stored
      shape or adds a store (DB version bump, alpha rule: 59-63, 67, 69, 70, 72, 73, 77),
      `src/data/backup.ts` where backup is named, `src/domain/support.ts`,
      `src/domain/entry.ts`, `src/domain/profile.ts`, `src/ai/prompt.ts`, `.specify/*.md`
      files by exact name.
- [x] `Depends on:` only real dependencies: 70 none (was 69, order only); 90 none (was 78);
      check the rest against each plan's content and drop order-only ones.
- [x] QUEUE.md order (overlaps make later plans wait, so independent ones go early):
      55, 58, 90, 70, 71, 59, 60, 56, 91, 61, 78, 62, 63, 92, 64, 65, 66, 67, 68, 69, 72,
      73, 77, 93. Update the reason text of moved lines.
- [x] AGENTS.md: add the lines `Commit mode: checkpoint` and `Test mode: checkpoint` (line
      start, the runner greps them) and a `## Checkpoint checks` section: cheap (about 30 s
      or less) `npm run check`, `npx vitest run <related tests>`, `git diff --check`;
      slow (checkpoint only) `npm test`, `npm run e2e`. Adjust the "Before finishing" line
      so it points to the checkpoint for the slow ones.
- [x] Verify: `.todo\run-queue.bat -DryRun -Slots 3` lists the slot verdict of each plan;
      no plan may be a barrier except 55 and 93, and the first few after 55 must show
      no unexpected overlap. Commit only these paths (`git commit -- <paths>`, the runner
      has 55 dirty), push.

## Finish
- [x] Tell the owner in Slovak: in the runner window press `3`, then `U` (the runner
      restarts with the new modes and 3 slots), or after 55 run `.todo\run-queue.bat -Slots 3`.
- [x] `git mv` this plan to `.todo/.done/` in the same commit.

## Done - 2026-12-16
Every open plan except 93 has `Parallel: yes` and a one-line `Touches:` of exact paths
(old prose in `Touch notes:`), db/backup/shared domain files included; order-only
dependencies dropped (61 no longer on 60, 67 and 68 on 64, 77 on 72, 64 also on 62,
69 on its real inputs). QUEUE.md reordered, AGENTS.md has the checkpoint modes and checks.
