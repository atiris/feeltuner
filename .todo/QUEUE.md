# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).

- [P1] 49-logo-body-marker.md - owner asked why the new logo and body marker are missing; small, first
- [P1] 50-home-centred.md - redesign base: Misty centred, city home; everything below builds on it
- [P1] 57-menu-drawer.md - after 50, the menu as a glass drop and a full grouped drawer
- [P2] 51-backdrop-tilt.md - after 50, the tilt sheen lives on the new home
- [P1] 52-talk-composer.md - after 50, the composer in the talk position
- [P1] 53-record-kinds.md - after 52, kind field with mind, body, day
- [P2] 54-people-family-around.md - after 53, people and the family/around types
- [P2] 55-partner-profile-lock.md - after 54, partner type, profile auto-lock, no diary PIN
- [P3] 56-need-finder.md - after 55, phrase search for feelings and needs
