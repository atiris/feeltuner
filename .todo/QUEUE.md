# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.


- [P1] ds-01-fix-1.md - spec audit: one Settings menu item, rate the day, lock; first-run language icon (owner)
- [P2] ds-01-fix-2.md - spec audit: every datum feeds advice (focus, give), relationship needs label, partner switch
- [P2] ds-01-fix-3.md - spec audit: scenario intent, avoid_when and dated sources
- [P1] ds-02-filter-and-stray-drops.md - broken feelings filter and stray drops, quick fixes before any design work
- [P1] ds-03-footer-band-home-journal.md - footer band, fear, home body entry, journal tabs and width; the frame the later pages build on
- [P2] ds-04-new-route.md - composer as `#/new`; the manual and the audits see it in the page frame
- [P2] ds-05-design-manual.md - component manual, `#/design` catalogue, creates the chained artifact; ds-06..ds-21 follow it
- [P2] ds-06-choice-panel.md - choice panel used by the scales, body page and people circle
- [P2] ds-07-scales.md - slider/scale/day rating family used by the body page and people circle
- [P2] ds-08-soap-hover.md - soap-bubble rim replaces the magnetic lean
- [P2] ds-09-filter-groups.md - poured chip groups, general-bottom order, inherited family animations
- [P2] ds-10-body-page.md - the body page, uses ds-06 and ds-07
- [P2] ds-11-people-circle.md - family + around become `people` with groups, uses ds-06 and ds-07
- [P2] ds-12-articles.md - article pipeline the communication help and question game reuse
- [P2] ds-13-communication-help.md - communication scenarios and articles, triggers on ds-11 people records
- [P2] ds-14-question-game.md - conversation questions, content files like ds-12
- [P3] ds-15-readme.md - README after every feature it documents
- [P2] ds-16-audit-whole-app.md - design audit 1/6, its design-fix-1 queues right after it
- [P2] ds-17-audit-home-misty-new.md - design audit 2/6
- [P2] ds-18-audit-journal-stats-city.md - design audit 3/6
- [P2] ds-19-audit-body-people-partner-day.md - design audit 4/6
- [P2] ds-20-audit-settings-profile-menu-help.md - design audit 5/6
- [P2] ds-21-audit-articles-talk-park-compass.md - design audit 6/6
