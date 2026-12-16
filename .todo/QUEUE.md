# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).

- [P2] 55-partner-profile-lock.md - after 54, relationship needs, partner and intimate types, profile auto-lock and the shared private key
- [P2] 58-emotion-vocabulary.md - before 56, about 135 concepts the phrase search matches against
- [P3] 56-need-finder.md - after 55 and 58, phrase search for feelings and needs
- [P2] 59-diary-dictation.md - after 55, sealed diary with on-device dictation
- [P2] 60-day-anchors.md - after 53, anchors, wins and gratitude on the day record
- [P2] 61-sources-boundaries.md - after 54 and 60, energy tags and boundary cards
- [P2] 62-load-thought-parking.md - after 59, calm/focus areas and parked thoughts
- [P2] 63-environment-compass.md - after 61, environment chips and the values compass
- [P2] 64-scenario-files.md - after 63, one file per scenario with the new signals, variants, fixtures
- [P2] 65-scenario-research.md - after 64, 15+ new research-based scenarios
- [P2] 66-trajectory-triggers.md - after 65, dwell and drift prevention scenarios
- [P2] 67-recommendation-log.md - after 66, the log, feedback and weighting
- [P3] 68-scenario-evaluation.md - after 67, dev-only model eval of the fixtures
- [P2] 69-desired-state.md - after 68, advice from the person's own history
- [P2] 70-storage-providers.md - after 69, Drive/Dropbox/OneDrive layer for backup
- [P2] 71-storage-settings.md - after 70, "My storage" settings for backup, spec
- [P2] 72-cloud-backup.md - after 71, automatic encrypted backup to own storage and restore
- [P2] 73-pairings-in-backup.md - after 72, pairing keys and peers travel in the encrypted backup
- [P2] 77-relay-backup.md - relay phase, after 73 and server plan 01: backup by login name
- [P2] 78-relay-push-events.md - relay phase, after server plan 02: answer and boundary pushes
- [P2] 90-design-rules.md - after the current queue: one design system, tokens and the glass bead
- [P2] 91-home-quick-log.md - after 90, home for quick logging, living drops, city off home
- [P2] 92-filter-search-bottom.md - after 91, filter and search docked at the bottom over the drops
- [P2] 93-pages-consistency.md - after 92, every page and the composer follow design-rules
