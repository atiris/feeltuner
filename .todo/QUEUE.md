# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.


- [P1] ow-01-ai-note-home-body-fear.md - owner 2026-12-18 small fixes (#22, home body pill, fear glance), independent, first
- [P1] ow-02-footer-fade-every-page.md - owner #35: every page fades under the footer like #/settings
- [P1] ow-03-slider-ends.md - owner: sliders stick or clip at the ends; the body panel (ow-12) needs it
- [P1] ow-04-tone-ambiguous.md - owner #32: Pleasant / Ambiguous / Unpleasant tone filter
- [P1] ow-05-contrast-tokens.md - contrast tokens early: the buttons (ow-07..10) and body (ow-11..14) build on them
- [P1] ow-06-contrast-surfaces.md - after ow-05: text on the liquid, settings #49, help search #62
- [P1] ow-07-buttons-one-glass-core.md - one glass recipe, rim and press for every button; after ow-05 tokens
- [P2] ow-08-buttons-home-sheets-firstrun.md - after ow-07: rollout home, sheets, menu, first run, PIN
- [P2] ow-09-buttons-composer-records-journal.md - after ow-07: rollout composer, records, journal
- [P2] ow-10-buttons-settings-people-pages.md - after ow-07: rollout settings, profile, people, pages
- [P1] ow-11-body-figure.md - after ow-07: the prototype's double figure as one component
- [P1] ow-12-body-mark-panel.md - after ow-11, ow-03: mark model and the two-column spot panel
- [P1] ow-13-body-page.md - after ow-12: #/body wired to figure and panel
- [P1] ow-14-body-in-feeling-record.md - after ow-13: same figure in "Cítiš to niekde v tele?", old BodyMap removed
