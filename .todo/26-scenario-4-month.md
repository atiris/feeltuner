# 26 Scenario test 4/5 - A month, a new phone and offline use

Depends on: 25-scenario-3-family.md
Read: `.specify/index.md` and the specs the story touches; `.scenarios/` (existing
scenarios, so this one adds a new variation instead of repeating them).

## Goal
Use the app the way a real person would over days, find every defect, fix it.
Rules for this plan: nothing goes to `BACKLOG.md` and no new plan is queued;
every defect found is fixed in this plan. Also take the `BACKLOG.md` entries the
story touches and fix them in step 2 (delete their lines). Do not start the queue
runner (this plan runs inside it). Fictional people and data only.

Story:
- 30 simulated days of irregular logging (gaps of several days, bursts), so the city
  districts move and stats over a long time make sense; pinned events, edits, undo.
- Install as PWA, go offline, keep logging, come back online; relay delivers queued
  snapshots to the partner afterwards.
- Encrypted export, wipe, import on a "new phone" (fresh browser context), merge
  with a few entries made there; everything incl. body marks and peers restored;
  wrong password rejected.
- Weak device: 4x CPU throttle and the static tier for one full day of use.
- The same check once against the live site https://feeltuner.com.

### Step 1 - Write and run the scenario [opus]
- [x] Write `.scenarios/scenario-4-month.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [ ] Run it per the `scenario-run` skill with the Playwright MCP at 390x844 (desktop
      where the story says), but triage differs: every defect, gap or awkward moment
      goes into `## Findings` below (symptom, where, severity), nothing elsewhere.
- [ ] Fix right away what is trivial; commit the scenario and findings.

Progress (2026-12-16, session 1): scenario written and committed. Gate passed (preview
4180, relay 8795 with `.playwright-mcp/relay-offset.mjs` preload, offset port 8796,
feeltuner.com 200). MCP: contexts()[1] = Lena (en-US, 390x844, isMobile, hasTouch,
acceptDownloads, notification prompt answered "denied", `page.clock.install` at Mon
2026-11-02 07:30), contexts()[2] = Marek (sk-SK). Both PIN 2580, relay on, paired by files
(`.playwright-mcp/m-setup.js`, gitignored). Logging driver `.playwright-mcp/month.js`:
set `window.__cfg = { ctx, sk, steps }` on the MCP's own page with `page.evaluate` in one
call, then run the file in the next (a filename run does not share `globalThis`); body =
[lowercase region label, sensation id]; shoulders sit on the back side, use head/chest/
stomach. A quick log saves at the tile tap, so a failed body step leaves an entry without
area (a run artefact, deleted). Done: P01 (A01 ok), P02 days 1-3 and day 8 (Nov 2: 4
moments, Nov 3: 1, Nov 4: 3 + key event "The move to a new flat", Nov 5-8 gap, Nov 9: 2;
Nov 3 Anger edited to 5/5, area Partner, note "It was about the dishes, not work."; a
delete + Undo restored the entry unchanged). Seen: quick log 2.4-2.9 s, 7-9 taps (A02 ok),
the gap shows as no days, no text (A03 part ok). Next: if the MCP browser is gone, redo
P01 with `m-setup.js` and a few entries fast; then day 9-10 (Nov 10: 1, Nov 11: 5),
check A03 edit in city/stats and A04, check Marek received the "feeling" shares, then P03.

### Step 2 - Fix the findings
- [ ] Fix every open finding by root cause, highest severity first, plus the touched
      backlog entries; an e2e for each fixed critical path; tick the finding.

### Step 3 - Re-run and finish the fixes
- [ ] Re-run the whole scenario; fix what still fails or what the fixes broke; all
      findings ticked. Skip this step (tick it) if step 2 left none open and the
      re-run is green.

## Findings

- [ ] F01 P2 - Quick log search finds nothing for the everyday English words "angry" and
      "upset" ("Nothing matches that word."), while "mad" finds Anger; "happy" lists
      Sadness second. Where: P02 day 2, quick log search (`searchConcepts` in
      `src/domain/journal.ts` and the EN aliases). Expected: the common adjective of every
      family finds its feeling first. Check SK too ("nahnevaná", "naštvaný").

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
