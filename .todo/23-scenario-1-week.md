# 23 Scenario test 1/5 - A week of an adult with a partner and kids

Depends on: 22-improve-5-whole.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- An owner (left-handed, Slovak) logs own feelings for 7 simulated days at random
  times (fake clock, 3-6 entries a day, seeded random): tune with blends, quick log,
  body map marks, life areas (a hard week at work next to home life), notes, a
  pinned key event; stats separate work from partner and inner causes.
- Logs for two children (one kid-mode profile used by the child itself, one logged
  by the parent), and the owner's feelings toward the partner.
- Intimate diary: several entries (closeness, desire, sexual activity, mood and
  energy before/after), checked never to appear in stats, city, journal, child,
  guest views, snapshots or plain export.
- "What helps me now" needs and notes based on love languages and their
  alternatives in different situations (after a conflict, a tired evening, a good day).
- A talk topic is activated; the partner (second browser context, paired) gets it
  through the relay with a notification and through the file path, answers, and the
  owner sees the answer.

### Step 1 - Write and run the scenario [opus]
- [ ] Write `.scenarios/scenario-1-week.md` with the `scenario-write` skill: intents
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
