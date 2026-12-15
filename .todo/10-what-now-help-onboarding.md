# 10 What now, help center and onboarding

Depends on: 09-city-stats.md
Read: `.specify/product.md` (Core experiences 6, 11), `.specify/emotion-model.md`.

## Goal
After naming comes "what now"; the system of emotions is explained clearly; first run
sets up the hand and the mode in a playful way.

### Step 1 - What now, help, first run
- [ ] What-now view for a concept, blend or district (opened after saving, from the
      journal, the city and the sandbox): "what it tells you", "why a small move", 2-3
      step cards grouped by goal, each with a "did it help?" tap stored on the entry
      (local only, shown later as "what usually helps you"); for a positive state
      "what led here" anchors. A "for someone close" tab uses `for_close`.
- [ ] Safety line: for hopelessness and panic concepts a calm card pointing to help
      lines (Slovak and international numbers in the locale files) without alarmism.
- [ ] Help center at `#/help`: renders the markdown help with the restricted renderer
      (headings, bold, italics, lists, links), table of contents, search; links from
      every "?" in the app to its section.
- [ ] First run (skippable, re-openable from settings): 1) language check; 2) "hold
      your phone in one hand and tap the drop that is easy to reach" - two drops
      bottom-left and bottom-right set handedness; 3) adult or kid mode; 4) the city
      metaphor in three short liquid scenes (kids version uses the illustrations from
      `assets/prompts.md` or placeholders). Adults never see the metaphor again unless
      they open it.
- [ ] e2e: first run on mobile for left hand, then what-now after a save.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844 in SK and EN:
first run, a save, what-now, help search; screenshots judged by a Sonnet subagent.
