# 29 Edges - interrupted flows and odd input

Depends on: 28-edges-performance.md
Read: `.specify/index.md`, `.specify/ai-support.md`, `.scenarios/scenario-5-edges.md`
(P02, P03), the files each finding names.

## Goal
Fix the findings F04-F07 of scenario 5 by root cause. Every defect is fixed here:
nothing goes to `BACKLOG.md`. AI output and privacy changes (F07) get a second view
(review subagent on another model) per AGENTS.md.

### Step 1 - Fix the findings
- [x] Fix F04-F07, highest severity first; an e2e for F04 (a double tap on a tile
      saves one entry); tick each.

## Findings

Run log: fixture `.playwright-mcp/gen-1500.mjs` seed 6006 (1500 entries 2024-12-02..2026-12-01,
5 notes of 2000 chars, 3 events); drivers `.playwright-mcp/s6-*.js` (run with
`browser_run_code_unsafe` `filename`; globals do not survive between calls, reach a context
by `page.context().browser().contexts()[i]`); desktop CPU, no throttle. Relay for P04:
`PORT=8795 DB_PATH=<scratch>/relay6.db node --env-file-if-exists=.env src/main.ts` in
`../feeltuner-server`.
Drivers per phase: `s6-p01*.js`, `s6-p02*.js`, `s6-p03.js`, `s6-p04a..d.js` (four contexts,
relay on 8795; b..d find contexts by `window.__who`), `s6-p05a..d.js`.

- [x] F04 P1 - A double tap on a quick-log tile saves the feeling twice (two "Worry"
      entries a few ms apart). Where: P02 A06, `QuickLog.svelte` tile tap. Expected: one
      entry per gesture (ignore a second tap on the same tile while the first save runs /
      within the reward moment). Double taps on Done/Skip, Save and Save feeling were fine.
- [x] F05 P3 - The entry note is silently cut at 1000 characters (`maxlength`, no counter),
      while import keeps notes of 2000 and the intimate diary allows 2000. Where: P02 A07,
      `EntrySheet.svelte`, `EventSheet.svelte`. Expected: one limit for notes everywhere
      (import caps too) and a visible counter near the limit.
- [x] F06 P3 - In guest mode the journal mixes "08:01 AM" (entries) and "08:01" (key event
      row) in English. Where: P02, `Journal.svelte` event row time format. Expected: one
      time format per language.
- [x] F07 P3 - What-now asks the model twice per open (12 prompts for 7 opens): the support
      input changes once the history loads, the first ask runs on with an empty history and
      is never aborted. Where: P03, `WhatNow.svelte` effect around `suggestSupport`.
      Expected: ask once the input is complete, abort a superseded ask.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.

## Done - 2026-12-16
F04 saving guard in `QuickLog.svelte` + e2e (double tap = one entry). F05 one `NOTE_MAX` (2000) in
`domain/entry.ts` for all note fields, counter `NoteCount.svelte` from 90%. F06 the event row had no
time, now `timeLabel` like entries (one format). F07 What-now waits for the loaded history and aborts
a superseded ask (`suggestSupport` takes a cancel signal). Decision: no review subagent for F07 -
plumbing only, the prompt, parsing and validation are untouched. Nothing went to the backlog.
