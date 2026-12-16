# Backlog

Everything found outside the current task, one line each, most important first:
`- [P1|P2|P3] <title> - <one line: what is wrong and where>`.
Search before adding; an entry is worked only when it is named.
- [P2] e2e flaky under 4 workers — each full `npm run e2e` times out a different 2-3 tests (city, profiles, relay; field+sandbox+tune run as a set fail the first test of each worker), all pass alone; likely the per-worker software-GL stage load (plan 34)
- [P3] Family hues defined twice - `src/app/theme.css` (`--hue-*`) and `src/gfx/color.ts` (`FAMILIES`) duplicate the family colors and ids now in `src/content/model.json`; derive both from the model
- [P2] Relay push notification untested in a real browser — needs a manual check with granted notification permission (plan 14b finish)
- [P3] Visual regression and coverage report missing - no screenshot snapshots of key views at 390x844 and no `@vitest/coverage-v8` for `src/domain` and `src/data`; left out of plan 17
- [P3] Leaving a fully paged journal is slow - with all 1500 rows shown (scrolled two years back), navigating away from `src/app/Journal.svelte` costs two ~125 ms long tasks on a fast desktop (unmount of ~3000 DropDot/BodyFigure); window or drop far rows (scenario 5 re-run, plan 30)
- [P2] e2e/hint.spec.ts fails on desktop even on the unchanged baseline — the Tune hint halo is not visible while Misty is dragged onto a drop
- [P3] Stale profile hint — `profiles.openHint` says "press and hold Misty to switch profile", but Misty has no long press (plan 44 removed it)
- [P2] Open menu covers the home feeling drops on a phone — at 390x844 the top bud (Settings) of the cascade in `src/app/dock-math.ts` `menuLayout` lands on the "Na začiatok" drops and their labels; for plan 43's menu restructure
- [P2] Composer crowds the bottom corner on desktop — at 1440x900 `src/app/composer-math.ts` keeps Misty near his corner and fixed 84 px arcs, so the drops fill ~600 px of a wide screen with small labels; scale the pull, arcs and label size with the viewport (visual review, plan 44)
- [P2] Adopt codex's new app icon (ideas/app-logo/) and body-position marker (ideas/body-marker/index.html) in FeelTuner - icons in public/ and manifest, marker in src/app/BodyMap.svelte/BodyFigure.svelte (owner asked 2026-12-16 mid plan 46)
- [P3] Look of the composer search panel at 390x844 and 1440x900 not reviewed with the Playwright MCP - src/app/SearchPanel.svelte covers the top ~46% of the screen; check it does not hide the arc (plan 46)
- [P3] Entry saved right after a full reload gets share level private - `defaultShare()` may read the profile before it has loaded; found by e2e that reloaded and logged at once.
- [P2] Backup import accepts only en/sk as a profile language — `src/data/backup.ts` line ~134 hardcodes the codes; use the locale registry `src/content/locales` (plan 40)
