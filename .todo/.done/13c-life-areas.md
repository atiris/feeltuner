# 13c Life areas - what a feeling is connected to

Depends on: 13b-body-map.md
Read: `.specify/emotion-model.md` (Life areas), `.specify/privacy-sharing.md`
(Share levels).

## Goal
One tap says whether a feeling comes from work, the partner, kids, my inner self or
another life area, so stats, advice and the partner's view can tell them apart.

### Step 1 - Areas in data, logging, stats, advice and sharing
- [x] Domain: `src/domain/area.ts` (pure) with all area ids from the spec (main,
      "more", `unknown`, `other` + text), adult and kid sets, ordering by use; the
      `Entry.areas?: string[]` and `areaOther?: string` (free `tag` stays). IndexedDB schema version
      bump with an explicit upgrade function (existing entries get no area, never a
      guess); export/import carry the field; unit test for upgrade and round trip.
- [x] Logging: an area row of small liquid chips in the save sheet, quick log (after
      the feeling, skippable, last used areas first) and kid log (kid set); entries
      written for a child or partner keep their own areas. Icons are original simple
      glyphs; texts EN + SK written natively.
- [x] Journal filter by area; stats "where it comes from": share of entries and
      mean valence per area over the chosen period, and which feelings dominate
      each area (counts, no percentages of a person); city districts unchanged.
- [x] What-now and the support rule engine take the area into account: add
      area-specific steps to `model.json` content (work: decompress after work, set a
      boundary, talk to a colleague; partner: talk request, needs; kids: co-regulate
      first; self: self-care; health: rest, see a doctor when it persists) with EN +
      SK texts; scenario triggers accept life areas (current entry and frequency,
      e.g. work 4+ times this week) in `src/domain/support.ts`, area reason codes
      backed only by such triggers; `src/ai/prompt.ts` sends area ids and frequent
      areas, never the `other` free text; tests for both engines.
- [x] Sharing: the snapshot carries areas at level `feeling` and `full`; the peer
      view says it plainly ("Lucia: stress, about work"), and partner advice for a
      non-partner area says it is not about you and how to support.
- [x] e2e: quick log anger with area work, stats show it under work, the peer view
      of a paired context shows "about work".

## Progress
- 2026-12-16, session 1: domain (`area.ts`, DB v6, tests) and logging done. `AreaChips`
  (always-visible chips in the save sheet, "more", `other` text), `AreaAfter` (the step
  after the body step in quick log and kid log). The kid picker shows `unknown` as a
  chip; `school`, `play`, `body` exist for kids only.
- Session 2: journal filter (`JournalFilter.area`) and stats `areaStats` ("where it
  comes from": count, share of entries that name any area, mean valence bar, top 3
  feelings; same lookback as the body heat). Open: none.
- Session 3: support engines. Triggers `areas` (current entry) and `areasOften`
  (areas named on `min` entries in the last 7 days, min 2-7); one `area` reason code
  for both. `SupportInput.areas` + optional `now`. 8 area scenarios (self audience).
  The AI prompt sends area ids and the 3 most frequent areas of 14 days; `other` is
  only the id ("something else"), never its text.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`. Playwright MCP at
390x844: picking an area costs one tap and can be skipped; SK wording fits.

## Done - 2026-12-16
Shipped: life areas in data (schema v6), logging (save sheet, quick log, kid log),
journal filter, stats "where it comes from", area-aware what-now steps, support
triggers and AI prompt, areas in the shared snapshot with "about work" and the
partner's "not about you" advice, e2e in `e2e/people.spec.ts`; the kid-log e2e skips
the new area step. Full `npm run check`, `npm test`, `npm run e2e` pass (drop and
field specs flake under parallel load, green alone). Left out: the visual Playwright
MCP check at 390x844 of the chips and Slovak wording (only the e2e at that viewport
ran); testing beyond essentials goes to plan 17.
