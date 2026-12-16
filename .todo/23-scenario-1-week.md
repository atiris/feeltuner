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
- [x] Write `.scenarios/scenario-1-week.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [ ] Run it per the `scenario-run` skill with the Playwright MCP at 390x844 (desktop
      where the story says), but triage differs: every defect, gap or awkward moment
      goes into `## Findings` below (symptom, where, severity), nothing elsewhere.
- [ ] Fix right away what is trivial; commit the scenario and findings.

Progress (2026-12-16, session 1): scenario written and committed. Run done through P01, P02
and part of P03 (Mon-Wed logged with the seeded driver `.playwright-mcp/week.js`, gitignored;
seed 23). Next session: restart the run from a wiped profile (or continue P03 from
Wednesday evening), then P04-P09. Setup that worked: `npm run build`, `npm run preview --
--port 4180 --strictPort` (stop any old preview first: vite's command lock refuses a second
one, and e2e needs the port lock free too), relay with `node --env-file .env src/main.ts`
from `../feeltuner-server` with `PORT=8795` and a scratch `DB_PATH` (no compose needed);
in the MCP: wipe IndexedDB/SW/caches, `page.clock.install`, then `page.clock.setSystemTime`
per moment. Driver pitfall: `page.goto('#/tune')` while already on `#/tune` does not restart
tuning; use "Naladiť ďalší pocit" or go home first.

Progress (2026-12-16, session 2): restarted from a wiped profile (PIN 2580, children Ema
and Samko; no language step in the intro - language follows the browser, switchable in
settings; accepted). Logged Mon-Fri with the driver (seed 23; the driver now goes home
before `#/tune`, dropped "únava" as F02 is known, logs the page text on a failure); one
tune per day still failed sporadically at 30 s and two blends came back "blend failed" -
look at the driver's failure text first in the next run. Tuesday key event "Porada o
reorganizácii" added. P04 half done: Ema logged joy (body + Priatelia) and fear via kid
tune; owner journal shows none of Ema's, Ema's switch to "Ja" asks the PIN, the diary
refuses her. Next session: rebuild + restart preview (source has the fixes F04-F08),
wipe and redo P01-P03 quickly with the driver (or continue), check the fixed findings in
the browser, then Samko from the owner's home (P04 S2), P05-P09.

### Step 2 - Fix the findings
- [ ] Fix every open finding by root cause, highest severity first, plus the touched
      backlog entries; an e2e for each fixed critical path; tick the finding.

### Step 3 - Re-run and finish the fixes
- [ ] Re-run the whole scenario; fix what still fails or what the fixes broke; all
      findings ticked. Skip this step (tick it) if step 2 left none open and the
      re-run is green.

## Findings

- [x] F01 P2 - Tune's save sheet sat under the dock drop: with the drop on the left its
      "Ešte nie" (cancel) button at 390x844 could not be tapped (the dock intercepted
      the pointer). Cause: Tune.svelte had its own inline sheet inside the app root's
      stacking context (z 6 under the dock's 5 on body). Fixed: Tune uses `Sheet.svelte`
      (portalled to body, z 61; scrim tap now closes it like "Ešte nie").
- [ ] F02 P3 - Quick log search "únava" (tiredness, also "unava") says "Také slovo sme
      nenašli": a tired person's first word is a body state, not a feeling, and the
      search dead-ends. Expected: body-state words (únava, hlad, zahltenie, ...) are
      found and lead somewhere (log the body state, or suggest the feelings that sit
      with it). Where: quick log search, `src/app/QuickLog.svelte` / `src/app/quick-log.ts`.
- [ ] F03 gap - The intimate diary cannot record whether there was sexual activity: its
      scales are mood/energy before-after, closeness, desire, tiredness, stress and a
      note (`src/domain/intimate.ts` `INTIMATE_SCALES`); the brief names a "sexual diary"
      and the story asks for it. Expected: an optional, private "what happened" choice
      (e.g. none / closeness or touch / sex), kept encrypted like the rest, never shared.
- [x] F04 P3 - Opening "Ladenie" from the menu while the tune result screen is shown
      keeps the old result instead of starting a new tuning (seen after a half-finished
      tune). Fixed (session 2): the menu and the letter shortcuts go through
      `openRoute` (router.svelte.ts); asking for the view already open bumps a visit
      counter that is part of App's `{#key}`, so the view starts afresh. Decision: an
      unsaved result is dropped, the person asked for a new tuning. Browser check pending.
- [x] F05 P3 - The own profile shows as "Ja" everywhere (switcher, children's view of
      the switcher) and cannot be named: no rename control (`Profiles.svelte`). Fixed:
      "Premenovať" on every profile row (inline name field, `renameProfile` in
      profile-state). Browser check pending.
- [x] F06 P3 - Journal rows do not show the life area (work vs partner is the point of
      this week): `Journal.svelte` meta showed only time, tag and pin. Fixed: the areas
      (or the "other" text) follow the time. Browser check pending.
- [ ] F07 P3 - Kid mode says "Fuj" in the tune pool (family kid word) but the result,
      home drop and journal say "Znechutenie" (`concept.disgust.label`); no kid label
      exists for concepts. Expected: one kid word per core concept where the adult label
      is hard (at least disgust; check EN "Disgust" vs "Yuck" too).
- [x] F08 P2 - Kid-mode Tune save sheet offered adult areas (Partner, Práca, Peniaze,
      Strata...) and the adult body map, while the kid quick-log area step uses kid
      areas. Fixed: Tune's sheet passes `kid={dock.kids}` to AreaChips and BodyMap and
      asks "O čom to je?". Browser check pending.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
