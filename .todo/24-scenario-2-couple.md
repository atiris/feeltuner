# 24 Scenario test 2/5 - A couple through tension and repair

Depends on: 23-scenario-1-week.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- Two adults (EN and SK) pair and both log for 5 simulated days at random times;
  a conflict on day 2, distance on day 3, repair on day 4-5.
- Share levels change over time (private -> district -> feeling -> full); the
  partner sees exactly what each level allows at each moment, nothing more.
- Help call from one, talk requests both ways with "now / later / not now"
  answers; "what can we do from our position" advice on the receiving side fits
  the shared state and the needs (love languages and alternatives).
- Intimate diary on both sides, one entry explicitly shared to the partner; the
  rest never leaves the device.
- Body map used under stress (chest, stomach), seen in stats afterwards.

### Step 1 - Write and run the scenario [opus]
- [ ] Write `.scenarios/scenario-2-couple.md` with the `scenario-write` skill: intents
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
