# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.


- [P1] rq-01-frame-header-menu.md - frame first: header, footer and drawer change what every later page and e2e sees
- [P2] rq-02-settings-polish.md - small settings fixes on the new frame
- [P2] rq-03-slider-headers.md - shared slider header used by later record/body plans
- [P2] rq-04-emotion-motion-add.md - drop motion and the add path before the Misty bead menu
- [P2] rq-05-misty-bead-menu.md - after rq-04 (the plus near Misty is gone); also the footer Games bead menu
- [P2] rq-06-body-page.md - body page labels and multi-mark
- [P1] rq-07-profiles-mode-guest-add.md - mode bug and guest privacy warning
- [P2] rq-08-my-profile.md - after rq-07 (shared add/name flow)
- [P3] rq-09-colour-mixer.md - after rq-08 (colour bead lives on Môj profil)
- [P2] rq-10-records-one-design.md - one record frame and notes for every kind
- [P2] rq-11-people-groups.md - people chips and needs
- [P2] rq-12-finder-filter.md - finder + icon filter
- [P2] rq-13-encrypt-at-rest.md - storage change last before the audit (DB version bump drops data)
- [P1] rq-14-audit.md - checks every ID of the 2026-12-18 request against the app
