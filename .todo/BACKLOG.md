# Backlog

Everything found outside the current task, one line each, most important first:
`- [P1|P2|P3] <title> - <one line: what is wrong and where>`.
Search before adding; an entry is worked only when it is named.
- [P2] Drop refraction barely visible - the soft backdrop gives the lens in `src/gfx/shaders/drop.frag.glsl` little to bend (judge rated it a marginal fail); add backdrop structure or a stronger lens, judged in `#/lab`
- [P3] Family hues defined twice - `src/app/theme.css` (`--hue-*`) and `src/gfx/color.ts` (`FAMILIES`) duplicate the family colors and ids now in `src/content/model.json`; derive both from the model
- [P3] Merged pool desaturates and rim sliver - after "merge" in `#/lab` (calm + connection) the teal pool reads pale blue-gray and a thin hard cyan sliver shows inside the rim in `src/gfx/shaders/field.frag.glsl`; judged from screenshots
- [P3] Dock menu labels of Settings and Sandbox touch at the arc top - polish in plan 15
- [P1] Owner feedback: brighter, livelier liquid UI - background and field read too dark (more positive palette), dock drop smaller, Home shows quick-add feeling drops without opening the menu (tap one: the rest shift aside and new options appear), and every drop gets slight random size/shape variation (field, dock, menu, result drops)
- [P3] City stats desktop layout - Patterns panel is one 44rem column on 1440px in `src/app/Stats.svelte`; lay the charts out in a grid
- [P3] Intimate diary entry shared to one partner - `.specify/privacy-sharing.md` allows it ("unless shared explicitly to one partner"), not built in plan 13: diary entries never enter a snapshot
- [P3] Relay devices never expire - `feeltuner-server` keeps every registered device row forever (registration is only rate limited); add `last_seen` by migration and drop idle devices without blobs after N days
- [P3] drop.spec flaky under full e2e load — e2e/drop.spec.ts failed once in a full run, passes alone
- [P2] Relay push notification untested in a real browser — needs a manual check with granted notification permission (plan 14b finish)
- [P2] Mobile Lighthouse performance 59 (high tier) / 80 (static) - LCP 4.1 s simulated slow 4G is the first-run text waiting for the 138 kB JS; add a static HTML shell or preload, and a 1.9 s long task in the WebGL stage under software GL (headless only, recheck on a device)
- [P3] Visual regression and coverage report missing - no screenshot snapshots of key views at 390x844 and no `@vitest/coverage-v8` for `src/domain` and `src/data`; left out of plan 17
- [P3] City light not drawn in the city - each logged day should light a window in its district on the `City.svelte` map; today the lights only show as a list in the collection (plan 17c)
- [P3] Reminder through the relay - the gentle reminder (plan 17c) is local only, so a closed browser without Periodic Background Sync never shows it; the relay would need a per-device schedule in `feeltuner-server` and a client opt-in in `src/app/reminder.ts`
