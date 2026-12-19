# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.

- [P1] drops-1-grid.md - one drop grid and the concept card; home is seen first
- [P1] drops-2-footer-toggles.md - the row of toggles, after the grid it opens into
- [P1] drops-3-option-drops.md - option drops for Misty and games, after the toggles
- [P1] drops-4-study.md - the study on option drops
- [P1] refine-1-tracks-choice.md - track header and multi-choice footer first: the audit and later plans build on them
- [P1] refine-2-input-confirm.md - ConfirmField, needed by the mixer, My profile and the welcome
- [P1] refine-3-mixer-me.md - colour mixer component and "About me", after ConfirmField
- [P1] refine-4-welcome-start.md - welcome start step and restore, after ConfirmField
- [P2] questions-spice-trust.md - after refine-1: its settings use the new track header
- [P2] refine-5-design-audit.md - the whole-app sweep last, on top of the new components

