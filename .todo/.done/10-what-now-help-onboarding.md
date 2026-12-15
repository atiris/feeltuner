# 10 What now, help center and onboarding

Depends on: 09-city-stats.md
Read: `.specify/product.md` (Core experiences 6, 11), `.specify/emotion-model.md`.

## Goal
After naming comes "what now"; the system of emotions is explained clearly; first run
sets up the hand and the mode in a playful way.

### Step 1 - What now, help, first run
- [x] What-now view for a concept, blend or district (opened after saving, from the
      journal, the city and the sandbox): "what it tells you", "why a small move", 2-3
      step cards grouped by goal, each with a "did it help?" tap stored on the entry
      (local only, shown later as "what usually helps you"); for a positive state
      "what led here" anchors. A "for someone close" tab uses `for_close`.
- [x] Safety line: for hopelessness and panic concepts a calm card pointing to help
      lines (Slovak and international numbers in the locale files) without alarmism.
- [x] Help center at `#/help`: renders the markdown help with the restricted renderer
      (headings, bold, italics, lists, links), table of contents, search; links from
      every "?" in the app to its section.
- [x] First run (skippable, re-openable from settings): 1) language check; 2) "hold
      your phone in one hand and tap the drop that is easy to reach" - two drops
      bottom-left and bottom-right set handedness; 3) adult or kid mode; 4) the city
      metaphor in three short liquid scenes (kids version uses the illustrations from
      `assets/prompts.md` or placeholders). Adults never see the metaphor again unless
      they open it.
- [x] e2e: first run on mobile for left hand (the what-now e2e is done: `e2e/whatnow.spec.ts`).
      Existing specs need a fixture that skips the first-run overlay (`addLocatorHandler`).

## Progress
- Part 1 done (what-now, safety, help): `WhatNow.svelte` opens from the journal entry sheet,
  the saved screen of Tune (automatically when a concept needs the safety card) and the city
  district sheet (no taps there: taps live on entries as `Entry.helped`, key
  `<concept>.<goal>`). Safety concepts: hopelessness, panic; lines in `safety.*` (SK and
  international; the owner should verify the numbers). Help center `#/help[/topic]` with
  `domain/help.ts` (bold, italic, `#/` and https links) and search; `?` links in Tune and
  city. Sandbox opens what-now in plan 11. First run and its e2e are still open.

## Done - 2026-12-15
Shipped: what-now sheet with safety card, help center with search and "?" links, and the first-run overlay (`FirstRun.svelte`, state in `first-run.svelte.ts`): language, handedness by tapping the corner drop, adult or kid mode, three liquid city scenes (generated drops, kid text variants; the owner's illustrations from `assets/prompts.md` are not wired in). Skippable; stored as `firstRunDone`; reopened from the settings placeholder ("Show the welcome again"). Specs share `e2e/fixtures.ts`, which skips the overlay via `addLocatorHandler`; `e2e/firstrun.spec.ts` covers the left-hand path. Verified: check, test (97), e2e (22); 390x844 screenshots of the hand and city steps read by me, not by a subagent. Left out: SK visual pass of the overlay, the kid illustrations.
