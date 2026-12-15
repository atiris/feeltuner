# 09 My city and long-term stats

Depends on: 08-quick-log-journal.md
Read: `.specify/emotion-model.md` (Districts), `.specify/product.md` (Core
experience 5).

## Goal
"The city is me": see which district I live in now, how I moved, and long-term
patterns, as a living liquid map rather than dry charts.

### Step 1 - District engine and city view
- [ ] `src/domain/districts.ts`: current district from entries (7-day exponential
      decay, intensity-weighted), district history with moves (changed for 2+ days),
      realistic next districts from neighbors; `src/domain/stats.ts`: family shares
      per week/month, intensity trend, top concepts, concept x tag co-occurrence with
      counts; unit tests with fictional series.
- [ ] City view: districts as large soft liquid regions on the field arranged as a
      stylized map (positions in model.json), the "me" drop sitting in the current
      district, faint paths to neighbor districts; tapping a district opens its
      description and what-now; a time scrubber (weeks) animates the drop moving
      through history, key events as markers on the scrubber.
- [ ] Stats panel: family share stream over time (smooth area, family colors), mood
      intensity line, top feelings, feeling x tag table with denominators; follow the
      `dataviz` skill for chart rules; all in SVG, theme aware.
- [ ] Empty and sparse states that invite, not nag (fewer than 5 entries).

## Finish
`npm run check`, `npm test`, `npm run e2e` (city renders, scrubber moves). Playwright
MCP at 390x844 and 1440x900 with 3 months of seeded fictional entries; screenshots
judged by a Sonnet subagent for readability and beauty.
