# Backlog

Everything found outside the current task, one line each, most important first:
`- [P1|P2|P3] <title> - <one line: what is wrong and where>`.
Search before adding; an entry is worked only when it is named.
- [P3] Family hues defined twice - `src/app/theme.css` (`--hue-*`) and `src/gfx/color.ts` (`FAMILIES`) duplicate the family colors and ids now in `src/content/model.json`; derive both from the model
- [P3] City stats desktop layout - Patterns panel is one 44rem column on 1440px in `src/app/Stats.svelte`; lay the charts out in a grid
- [P3] Intimate diary entry shared to one partner - `.specify/privacy-sharing.md` allows it ("unless shared explicitly to one partner"), not built in plan 13: diary entries never enter a snapshot
- [P3] Relay devices never expire - `feeltuner-server` keeps every registered device row forever (registration is only rate limited); add `last_seen` by migration and drop idle devices without blobs after N days
- [P2] Relay push notification untested in a real browser — needs a manual check with granted notification permission (plan 14b finish)
- [P2] Mobile Lighthouse performance 59 (high tier) / 80 (static) - LCP 4.1 s simulated slow 4G is the first-run text waiting for the 138 kB JS; add a static HTML shell or preload, and a 1.9 s long task in the WebGL stage under software GL (headless only, recheck on a device)
- [P3] Visual regression and coverage report missing - no screenshot snapshots of key views at 390x844 and no `@vitest/coverage-v8` for `src/domain` and `src/data`; left out of plan 17
- [P3] City light not drawn in the city - each logged day should light a window in its district on the `City.svelte` map; today the lights only show as a list in the collection (plan 17c)
- [P3] Reminder through the relay - the gentle reminder (plan 17c) is local only, so a closed browser without Periodic Background Sync never shows it; the relay would need a per-device schedule in `feeltuner-server` and a client opt-in in `src/app/reminder.ts`
