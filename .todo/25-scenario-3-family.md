# 25 Scenario test 3/5 - A family device with kids and a guest

Depends on: 24-scenario-2-couple.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- One phone, an owner with a PIN, two child profiles (ages about 6 and 10), a
  grandparent trying the app in guest mode.
- Kids log alone in kid mode over 4 simulated days (friendly drop questions, kid body
  figure), the parent logs for them quickly from the owner profile.
- Guest cannot reach other profiles, export or settings beyond language; leaving
  needs the PIN and wipes guest data.
- Wrong PINs hit the lockout; the child cannot open the intimate diary or the owner
  journal; language switch EN <-> SK mid-week keeps all history readable.
- Parent reads what-now for a child's feeling and the kids' city story.

### Step 1 - Write and run the scenario [opus]
- [ ] Write `.scenarios/scenario-3-family.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [ ] Run it per the `scenario-run` skill with the Playwright MCP at 390x844 (desktop
      where the story says), but triage differs: every defect, gap or awkward moment
      goes into `## Findings` below (symptom, where, severity), nothing elsewhere.
- [ ] Fix right away what is trivial; commit the scenario and findings.

### Step 2 - Fix the findings
- [ ] Fix every open finding by root cause, highest severity first, plus the touched
      backlog entries; an e2e for each fixed critical path; tick the finding.

### Step 3 - Re-run and finish the fixes
- [ ] Re-run the whole scenario; fix what still fails or what the fixes broke; all
      findings ticked. Skip this step (tick it) if step 2 left none open and the
      re-run is green.

## Findings

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
