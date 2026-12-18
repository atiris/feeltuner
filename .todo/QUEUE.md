# Queue

The order in which `.todo/run-queue.ps1` implements the open plans, top first,
each in its own clean session. One line per plan in `.todo/`:
`- [P1|P2|P3] <plan>.md - <why it sits at this position>`. A plan that is not
listed here is never run. Lines whose plan has moved to `.todo/.done/` are
skipped, and the session that finishes a plan removes its line. The order here
is prose; the runner reads dependencies and slot eligibility from each plan's
header (`Depends on:`, `Parallel: yes`, `Touches:`). A plan whose Touches overlap
an earlier open plan waits, so independent plans sit early.


- [P1] household-1-owner-pin.md - owner, children and guest; only the owner PIN ends guest or a child-written profile
- [P1] household-2-welcome-vocabulary.md - after household-1: the welcome asks for the vocabulary, name required
- [P2] vocabulary-growth.md - after household-2: simple vocabulary grows finer on request
