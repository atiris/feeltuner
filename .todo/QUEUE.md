# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).
- [P1] 01-foundation.md - empty installable bilingual shell, storage and tests
- [P1] 02-the-drop.md - signature visual first, so the owner can judge and tune it early
- [P1] 03-content-model.md - model and English texts everything else runs on
- [P1] 04-content-sk-help.md - native Slovak and help, after the English model
- [P1] 05-liquid-field.md - metaball medium, after the drop's WebGL core
- [P1] 06-drop-dock-menu.md - the drop becomes the navigation, after the field
- [P1] 07-tune.md - progressive questions, needs drop, field and both languages
- [P1] 08-quick-log-journal.md - fast logging and the journal, after tune saves entries
- [P2] 09-city-stats.md - districts and long-term view, after there are entries
- [P2] 10-what-now-help-onboarding.md - guidance, help center, first run
- [P2] 10b-support-ai.md - support scenarios and on-device AI, extends what-now
- [P2] 11-sandbox-sound.md - free mixing and optional tones
- [P2] 12-profiles-kids-guest.md - several profiles, kids, guest lock
- [P2] 13-partner-intimate.md - share levels, QR exchange, intimate diary
- [P2] 14-data-sync-settings.md - backup, backend seam, liquid settings
- [P2] 15-visual-polish.md - mobile-first polish pass over everything
- [P3] 16-release.md - GitHub Pages, license, README, scenario
- [P3] 17-hardening-tests.md - postponed test depth once features stand
