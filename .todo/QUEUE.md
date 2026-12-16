# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).
- [P1] 34-natural-water.md - removes the sparkle and makes the background natural; the owner is testing the look now
- [P1] 31-misty-intro.md - Misty's arrival and home side; 32 and 33 build on it
- [P1] 32-misty-intro-profile-ai.md - after 31: welcome steps 2 and 3
- [P1] 33-misty-hint.md - after 31: Misty explains an emotion he is dropped on
- [P1] 35-menu-zigzag.md - looser, liquid menu
- [P1] 36-look-variants.md - after 31, 34, 35: alternatives and the picker for the owner
