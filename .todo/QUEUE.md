# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.


- [P1] relay-default-pazin.md - owner: tiny, independent; default relay feeltuner.pazin.sk and 1-char login names for the live test accounts
- [P1] ow-01-ai-note-home-body-fear.md - owner 2026-12-18 small fixes (#22, home body pill, fear glance), independent, first
- [P1] ow-02-footer-fade-every-page.md - owner #35: every page fades under the footer like #/settings
- [P1] ow-02b-scroll-indicator.md - after ow-02 (same page frame): scroll thumb only between header and footer
- [P1] ow-03-slider-ends.md - owner: sliders stick or clip at the ends; the body panel (ow-12) needs it
- [P1] ow-04-tone-ambiguous.md - owner #32: Pleasant / Ambiguous / Unpleasant tone filter
- [P1] th-01-theme-tokens.md - owner: 4 themes, light default; role tokens and theme state first, everything after builds on them
- [P1] th-02-light-liquid.md - after th-01: light WebGL background (lighter than today), palettes per theme
- [P1] th-03-theme-settings.md - after th-02: Svetlá / Automatická / Tmavá and Štandardný / Vysoký in Settings
- [P1] th-04-dark-and-high.md - after th-03: measure and tune dark and both high-contrast themes
- [P1] th-05-contrast-surfaces.md - after th-04: text on the liquid, #49, #62, disabled 0.6 in all 4 themes
- [P1] fd-01-wheel-tree.md - after the themes, before the buttons: model only (eight basics incl. Nepohoda, Na pomedzí; derived levels), so ow-08 and the body panel already meet the new tree
- [P1] fd-02-fine-vocabulary.md - after fd-01: content only, the fine level to the wheel's outer ring
- [P1] ow-07-buttons-one-glass-core.md - after the theme series: one glass recipe, rim and press for every button in theme tokens
- [P2] ow-08-buttons-home-sheets-firstrun.md - after ow-07: rollout home, sheets, menu, first run, PIN
- [P2] ow-09-buttons-composer-records-journal.md - after ow-07: rollout composer, records, journal
- [P2] ow-10-buttons-settings-people-pages.md - after ow-07: rollout settings, profile, people, pages
- [P1] ow-11-body-figure.md - after ow-07: the prototype's double figure as one component
- [P1] ow-12-body-mark-panel.md - after ow-11, ow-03: mark model and the two-column spot panel
- [P1] ow-13-body-page.md - after ow-12: #/body wired to figure and panel
- [P1] ow-14-body-in-feeling-record.md - after ow-13: same figure in "Cítiš to niekde v tele?", old BodyMap removed
- [P1] fd-03-drill-home.md - after the buttons and body series: the drill picker is built once on the one glass and the final body figure, home first
- [P1] fd-04-group-body-whom.md - after fd-03 and ow-14: more feelings during the body question, body and "Voči komu?" once
- [P1] fd-05-misty-quick-menu.md - after fd-04: Misty tap builds the record menu, pours while a drop is marked
- [P1] fd-06-drill-composer-finder.md - after fd-05: the same drill in the composer and search/filter results
- [P1] fd-07-drill-panels-records.md - after fd-06: body panel, partner/people, editing, kids' log
