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
- [x] Audit both files, write the report (`.research/spec-audit-20261217.md`).
- [x] Fix plans written and queued, or bullets added to `ds-*` plans; backlog folded.
- [x] Spec text corrections (home-and-records, product, design-rules, wellbeing, ai-support, emotion-model).

## Finish
`git diff --check`; commit (`docs(spec): audit against wellbeing and home specs`), push,
move to `.todo/.done/` with `## Done` listing the fix plans and folded backlog lines.

## Done - 2026-12-17
Shipped: the audit report `.research/spec-audit-20261217.md`; spec text fixes where the
spec was wrong or contradictory (drag springs back and still opens a card, basic-feeling
animations, spread rule, twelve only with the filter, no city parallax, intimate has no
feelings, lock on the profile page, rule 1 for structured data only, `for`, 58
scenarios, way-out feeling moves to the composer picker); owner's mid-run requests: one
Settings item in the menu (spec changed) and a universal language icon plus a wider
panel on the first-run language question (in fix 1). Fix plans queued:
`ds-01-fix-1.md` (menu, first run, hardening language e2e), `ds-01-fix-2.md` (focus,
partner give, relationship needs label, compass minimum, partner switch, tilt still
tier), `ds-01-fix-3.md` (scenario metadata). Backlog folded and removed: filter-search
e2e and dock bead e2e (ds-02), Misty under the content and home-city e2e (ds-03),
composer search overlap and way-out feeling (ds-04), Misty 80 px (ds-17, with the finder
sheet recipe), hardening language e2e (fix 1). Day record one-at-a-time went to ds-07.
Backlog line "Model prompt ignores ..." extended with load and anchors. Decision: the
partner record gets its own Fine-tuning switch rather than an exemption in the spec.
