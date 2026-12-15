# 09 My city and long-term stats

Depends on: 08-quick-log-journal.md
Read: `.specify/emotion-model.md` (Districts), `.specify/product.md` (Core
experience 5).

## Goal
"The city is me": see which district I live in now, how I moved, and long-term
patterns, as a living liquid map rather than dry charts.

### Step 1 - District engine and city view
- [x] `src/domain/districts.ts`: current district from entries (7-day exponential
      decay, intensity-weighted), district history with moves (changed for 2+ days),
      realistic next districts from neighbors; `src/domain/stats.ts`: family shares
      per week/month, intensity trend, top concepts, concept x tag co-occurrence with
      counts; unit tests with fictional series.
- [x] City view: districts as large soft liquid regions on the field arranged as a
      stylized map (positions in model.json), the "me" drop sitting in the current
      district, faint paths to neighbor districts; tapping a district opens its
      description and what-now; a time scrubber (weeks) animates the drop moving
      through history, key events as markers on the scrubber.
- [x] Stats panel: family share stream over time (smooth area, family colors), mood
      intensity line, top feelings, feeling x tag table with denominators; follow the
      `dataviz` skill for chart rules; all in SVG, theme aware.
- [x] Empty and sparse states that invite, not nag (fewer than 5 entries).

## Finish
`npm run check`, `npm test`, `npm run e2e` (city renders, scrubber moves). Playwright
MCP at 390x844 and 1440x900 with 3 months of seeded fictional entries; screenshots
judged by a Sonnet subagent for readability and beauty.

## Progress
- Step 1 done. Decisions: district pools are the shared liquid field's balls (cleared on leaving the map; map tab never scrolls, patterns tab does); the "me" drop sits at the dominant district leaning 35% to the weighted center; scrubber steps one day (not a week) with Play, key events as diamonds; "moved" shown from the 2-day rule, current district from the raw 7-day weighted center; patterns need 5+ entries; the family stream skips empty weeks. District what-now reuses the existing advice texts (full what-now UI is plan 10). Skipped tests for plan 17: component tests of City and Stats.

## Done - 2026-12-15
Shipped: `domain/districts.ts` and `domain/stats.ts` with unit tests, City view (liquid district map, me drop, neighbor paths, district sheet, scrubber with play and event markers), Patterns panel (family stream, intensity line, top feelings, feeling x tag table with denominators), invitations for empty and sparse states, EN and SK texts, e2e of the critical path. Verified: check, test, e2e (18 pass); screenshots at 390x844 and 1440x900 with 90 seeded days judged by a Sonnet subagent, its fixes applied (axis label clipping, larger desktop pools, stronger active tab). Left out: nothing planned.
