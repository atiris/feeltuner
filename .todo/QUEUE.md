# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.

- [P1] 58b-tune-large-vocabulary.md - all 8 failing unit tests on main; blocks the first green checkpoint
- [P1] ui-1-page-frame.md - one header and dock for every route; the later UI plans build on it
- [P1] ui-2-magnetic-hover.md - after ui-1, global hover on buttons and feelings
- [P1] ui-3-welcome-gathering.md - after ui-1, coloured gathering and the language card
- [P1] ui-4-welcome-cards.md - after ui-3, who card, restore choices, AI consent
- [P1] ui-5-settings.md - after ui-1, automatic quality and tilt, readable settings
- [P1] ui-6-profile-page.md - after ui-5 (kid mode moves here)
- [P1] ui-7-profile-chooser.md - after ui-6, the chooser page from the menu
- [P1] fix-checkpoint-20261217.md - 47 failing e2e on main, after 58b and the UI plans (no fixing tests of UI about to change); ends with the first green checkpoint

