# 47 - Sandbox = composer without saving; old logging views removed

Owner: the sandbox does not work on a phone (jumps, finger moves fail). It becomes
the composer in a mode that never saves, so a person can try feelings and blends.
Quick log, the old Tune page and the body route are replaced by the composer.

Depends on: 45-composer-context.md, 46-composer-search.md
Touches: `src/app/Sandbox.svelte`, `src/domain/sandbox.ts`, `src/app/QuickLog.svelte`,
`src/app/quick-log.ts`, `src/app/Tune.svelte` (what is left), `src/app/BodyNow.svelte`,
`src/app/routes.ts`, `src/app/App.svelte`, `src/content/locales/*.json`, `e2e/`,
`.specify/product.md`.

### Step 1 - Sandbox mode and cleanup
- [ ] `#/sandbox` opens the composer with `mode: 'sandbox'`: the same layers, search
      and pour; confirm shows the poured feelings' meaning, their blend (if two form a
      known crossroad) and what-now, and a "Vyprázdniť" to start again. Nothing is saved,
      nothing reaches stats, collection or rewards. A small label says it is the sandbox.
- [ ] Remove the old Sandbox view and its domain code if the composer covers it,
      QuickLog, the Tune page leftovers, BodyNow and routes `log`, `body`, `tune`,
      with their texts, tests and help sections; help texts describe the composer.
- [ ] Zero dead code: `npm run check` and a search for removed keys.
- [ ] Check: one e2e (sandbox pour twice, confirm shows the blend, journal unchanged),
      Playwright MCP at 390x844.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
`#/sandbox` opens the composer with `sandbox: true` (`Sandbox.svelte` only opens it): same layers and search, no context drops; confirm opens a meaning panel (glosses, curated blends, what-now sheet, "Empty Misty", "Keep mixing"); nothing is saved. Closing returns home. Removed: QuickLog and BodyNow views, routes `log`/`body`, the old sandbox view (tray, shake, `trayConcepts`, `ShakeDetector`, `blendIdOf`) and their texts; help texts describe the composer. The Tune page was already gone. e2e specs that logged through `#/log` now use `logFeeling`/`pourFeeling` (fixtures) through the composer.
Left out: entries from the composer do not record `blendId` (the collection's blends stay empty); not planned here.
