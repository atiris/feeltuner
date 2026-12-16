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
- [x] Write `.scenarios/scenario-3-family.md` with the `scenario-write` skill: intents
      and outcomes, phases per simulated day, assertions (privacy, data, liquid
      response, EN/SK texts), budgets (quick log <= 10 s, taps). Simulated days use
      the Playwright clock (`page.clock`) or the app's own date seam; the relay runs
      from `../feeltuner-server` compose where the story needs it.
- [ ] Run it per the `scenario-run` skill with the Playwright MCP at 390x844 (desktop
      where the story says), but triage differs: every defect, gap or awkward moment
      goes into `## Findings` below (symptom, where, severity), nothing elsewhere.
- [ ] Fix right away what is trivial; commit the scenario and findings.

Progress (2026-12-16, session 1): scenario written and committed (no relay: one device).
Run done P01-P05 and P06 started, all inline with `browser_run_code_unsafe` on a second
context (`browser.newContext` 390x844, isMobile, locale sk-SK, `page.clock.install` at
Mon 2026-12-07 07:30; contexts()[1].pages()[0]). State reached: Jana (owner, PIN 2580),
kids Ema and Tomáš (no PIN); Ema: Radosť (tune, Škola, chest warm), Strach (quick, stomach
butterflies, Ja); Tomáš: Hnev (tune, Hra, hands); Jana logged for Ema Smútok (Priatelia)
and Tomáš Radosť (Škola) from home's drops in 2 taps; Jana own Smútok. A01, A02, A05
(owner PIN asked; siblings switch freely - by spec, PIN per profile is optional),
A06 (2 taps, ~1.3 s), A07-A11 ok (guest sees only demo data, settings only language +
leave, typed routes fall back to home, guest survives reload, leaving wipes it, lockout
after 5 misses 30 s then 60 s, survives reload, right PIN works after). Decision:
language is per profile (Jana EN keeps the kids in SK) - by design, each person reads
their own language; A12 still has to check SK->EN on a kid profile and back.
Next session: redo the state fast (the MCP browser is probably gone), finish P06
(switch Tomáš to EN, log once, back to SK, read all three journals), then P07.
Drive tips: the hands region is two circles, click at its bbox left circle with the mouse;
the parent's child log is a dialog ("Ako sa cíti Ema?").

### Step 2 - Fix the findings
- [ ] Fix every open finding by root cause, highest severity first, plus the touched
      backlog entries; an e2e for each fixed critical path; tick the finding.

### Step 3 - Re-run and finish the fixes
- [ ] Re-run the whole scenario; fix what still fails or what the fixes broke; all
      findings ticked. Skip this step (tick it) if step 2 left none open and the
      re-run is green.

## Findings

- [ ] F01 P2 - A child's settings offer the on-device AI switch ("Múdre návrhy", ~606 MB
      download, adult text about tags and life areas); a 6-year-old can start the download.
      Where: Settings "Tóny, pripomienka a múdre návrhy" in a child profile. Expected: the
      AI opt-in (and other owner-level choices) only outside child profiles.
- [ ] F02 P2 - Kid mode shows adult words (spec: everything a child reads is in a child's
      words): the body-state/need line under the tune result ("Zahltenie", "Nepokoj v tele",
      "Potrebujem priestor"), the "Neviem" comparison screen (adult examples such as
      "Niekto si pred všetkými pripíše zásluhy za tvoju prácu", contrasts naming
      "Spokojnosť", "Frustrácia"; it also says pick „možno" but no such button exists),
      the details note placeholder ("prednáška, prechádzka, telefonát..."), and the saved
      screen's "A čo ďalej?" line for anger (adult gloss "Niekto prekročil niečo...").
- [ ] F03 P2 - Quick log search misses common adjective forms: SK "unavená", "vyčerpaná"
      find nothing (only the noun "únava"), EN "curious" finds nothing (only "curio...").
      Where: `searchConcepts`/`searchBodyStates` in `src/domain/journal.ts` and aliases.
- [ ] F04 P2 - Guest demo entries show raw English tags in a Slovak UI ("18:00 · family",
      "· home") and an English key event "Demo". Where: `demoData` in
      `src/domain/profile.ts` (tags instead of areas, literal title).
- [ ] F05 P2 - Leaving guest mode after switching the language: the PIN pad title stays in
      the old language ("Enter your PIN to leave" with Slovak buttons). Where:
      `leaveGuest` in `src/app/Profiles.svelte` computes its title once.
- [ ] F06 P3 - Logging for a child from the owner's home speaks to the parent as the child:
      "Cítiš to niekde v tele?" and the toast "Máš novú nálepku na dnes" (it is Ema's sticker).
- [ ] F07 P3 - The PIN pad opened during a lockout (e.g. after a reload) shows no lockout
      until 4 digits are typed; it should say "wait N s" at once.
- [ ] F08 P3 - The saved screen's sticker toast covers the breadcrumb and the "Uložené"
      heading at 390x844.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.
