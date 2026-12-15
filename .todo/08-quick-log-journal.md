# 08 Quick log and journal

Depends on: 07-tune.md
Read: `.specify/product.md` (Core experiences 3, 4), `.specify/competitors.md` (What
users ask for).

## Goal
Fast repeat logging and a journal that is pleasant to browse, edit and pin events in.

### Step 1 - Quick log, journal, events
- [ ] `src/data/entries.ts`: repository for entries and events (create, update,
      soft-delete with undo, list by profile and time range); DB schema version bump
      with an upgrade function if 07's store needs new indexes; tests.
- [ ] Quick log (menu item and long-press on the drop): a sheet with the 8 most recent
      and frequent concept drops of the profile's level plus search by label or alias
      (both languages' aliases of the current locale); tap = intensity 3 by default,
      vertical drag on the drop to change; saved in 2-3 taps; undo toast 5 s.
- [ ] Journal view: vertical timeline grouped by day; each entry a small liquid drop
      in its feeling colors (blend = two-tone), intensity as size, tag and note
      preview; days without entries are just gaps (no streaks, no guilt).
- [ ] Entry detail sheet: edit feelings, intensity, tag, note, delete with undo.
- [ ] Key events: pin an entry as a key event or add a standalone event (title, date,
      note); shown as markers on the timeline.
- [ ] Filters: by family, concept, tag, time range.
- [ ] The dock drop tint now follows the latest entry.
- [ ] e2e: quick log in 3 taps, edit, undo delete, pin an event.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844 with 40 fictional
entries seeded through the app store: scroll, filter, edit; screenshots judged by a
Sonnet subagent.
