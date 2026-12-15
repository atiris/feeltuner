# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).
- [P2] 13-partner-intimate.md - share levels, QR exchange, intimate diary
- [P2] 13b-body-map.md - two-tap body figure, uses 13's save sheet
- [P2] 13c-life-areas.md - work, partner, kids... as the source of a feeling
- [P2] 14-data-sync-settings.md - backup, backend seam, liquid settings
- [P2] 14b-relay-server.md - opt-in relay and push on 14's SyncAdapter
- [P2] 15-visual-polish.md - mobile-first polish pass over everything
- [P3] 16-release.md - feeltuner.com via Pages, license, README, scenario
- [P3] 17-hardening-tests.md - postponed test depth once features stand
- [P3] 17b-play-and-ease.md - simple, readable, beautiful, playful
- [P3] 17c-daily-return.md - rewards for coming back, no guilt
- [P3] 18-improve-1-logging.md - review + user research + improve: logging core
- [P3] 19-improve-2-partner.md - review + research + improve: partner, intimacy
- [P3] 20-improve-3-insight.md - review + research + improve: city, stats, support
- [P3] 21-improve-4-family.md - review + research + improve: kids, profiles, first run
- [P3] 22-improve-5-whole.md - review + research + improve: whole app
- [P3] 23-scenario-1-week.md - scenario + fixes: a week with partner and kids
- [P3] 24-scenario-2-couple.md - scenario + fixes: couple tension and repair
- [P3] 25-scenario-3-family.md - scenario + fixes: family device and guest
- [P3] 26-scenario-4-month.md - scenario + fixes: a month, new phone, offline
- [P3] 27-scenario-5-edges.md - scenario + fixes: edges, stress, accessibility
