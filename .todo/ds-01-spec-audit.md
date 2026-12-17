# DS 01 - Spec audit: the app against wellbeing.md and home-and-records.md

Owner, 2026-12-17: "Zhodnoť či sa aplikácia neodkláňa od mojich požiadaviek" - check
whether the app drifted from `.specify/wellbeing.md` and `.specify/home-and-records.md`.
The new features of the same request already have WHAT/WHY (`.specify/guidance.md`,
`home-and-records.md` Page frame, `#/new`, `people`, Body page, `design-rules.md`
Components) and their own plans `ds-02` ... `ds-21`; this plan does not redo them.

## Decisions
- Walk both spec files section by section; for each promise check the code (and the
  running app at 390x844 where it is a UI promise). Record each finding in
  `.research/spec-audit-20261217.md`: section, promise, what the app does, verdict
  (ok / deviation / partly), where in the code.
- A deviation already covered by a queued `ds-*` plan: add a bullet to that plan's
  Decisions instead of a new plan (keep it under 80 lines).
- Other deviations: small ones grouped into fix plans `ds-01-fix-<n>.md` (sonnet, one
  step each, at most about 50 lines), queued directly after this plan, in the order
  they should run; minor or unclear ones become one backlog line each (search first).
- A spec sentence that is wrong rather than the app (the app is better, or the two spec
  files contradict each other): fix the spec text and say so in the report.
- Backlog: the P1/P2 lines about UI that a later `ds-*` plan touches (filter, dock bead,
  Misty under the content, composer search overlap, way-out feeling, Misty 80 px,
  home-city e2e, hardening language e2e) are folded into that plan as a bullet and
  removed from `BACKLOG.md`.

### Step 1 - Audit, report, fix plans [opus]
- [ ] Audit both files, write the report.
- [ ] Fix plans written and queued, or bullets added to `ds-*` plans; backlog folded.
- [ ] Spec text corrections, if any.

## Finish
`git diff --check`; commit (`docs(spec): audit against wellbeing and home specs`), push,
move to `.todo/.done/` with `## Done` listing the fix plans and folded backlog lines.
