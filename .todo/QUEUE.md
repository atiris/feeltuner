# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`).

- [P1] 38-polish-fixes.md - quick fixes from the owner's phone review, Misty steadiness
- [P2] 39-firstrun-who.md - shorter first run, inline name confirm
- [P1] 41-one-look.md - one look, no drops, variants end; menu B needed by 43
- [P1] 42-emotion-tree.md - tree and similar feelings the composer needs
- [P1] 43-menu-restructure.md - after 41; frees Misty's tap for the composer
- [P2] 48-body-figure.md - new figure before the composer uses it in 45
- [P1] 44-composer-core.md - after 42, 43; the new way to log
- [P1] 45-composer-context.md - after 44, 48; whom, where, body, note
- [P2] 46-composer-search.md - after 44; questions and filter
- [P2] 47-sandbox-composer.md - after 45, 46; sandbox on the composer, old views removed
- [P3] 40-language-picker.md - independent; many languages later
