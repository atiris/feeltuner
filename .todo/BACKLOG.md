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
- [P3] Entry saved right after a full reload gets share level private - `defaultShare()` may read the profile before it has loaded; found by e2e that reloaded and logged at once.
- [P2] Backup import accepts only en/sk as a profile language — `src/data/backup.ts` line ~134 hardcodes the codes; use the locale registry `src/content/locales` (plan 40)
- [P3] Private records not bound to their place - `src/data/private-store.ts` seals without AES-GCM additional data and the `private` store is keyed by id alone, so a box can be swapped between records or a restored id can overwrite another profile's record
- [P2] journal e2e "long journal" fails on main — e2e/journal.spec.ts:67 "a long journal opens on its newest days and pages back to an old entry" fails in both projects, also without plan 55 changes

- [P2] Own storage never tried live - `src/storage/` (plan 70) is built from docs only: register Google/Dropbox/OneDrive client ids in `.env.local`, then try connect, write, read, refresh and disconnect for each; open: CORS of Dropbox token/revoke endpoints, OneDrive app folder for work accounts
- [P2] Diary switch shows in kid mode - `src/app/Me.svelte` lists every FEATURES switch; `diary` is an ADULT_FEATURES one that kid mode never has (plan 59), so hide its switch there (and the diary as a RecordKind in `domain/composer.ts` would retire the Composer-local bead)
- [P2] Browser AI forces the support schema on phrase search - `src/ai/runtime.ts` browserRuntime.ask always passes RESULT_SCHEMA as responseConstraint, so a Prompt API answer to plan 56's phrase prompt (`{ ids }`) is always invalid and falls back to word matching; carry the schema in ModelPrompt (`src/ai/prompt.ts`) and use it there
- [P2] Source tags not wired outside plan 61 Touches - AfterLog needs a sources step for mind quick logs, WhatNow.svelte must feed SupportInput.sources (recent 3 days + topPlusSources), ai/prompt.ts must send modelSources ids only
- [P2] Sources drop for mind records — composer has no "what gave/took energy" chips for mind entries (day record only); needs `logEntry` to accept `sources` (plan 61 left it out of Touches)
- [P2] e2e for Boundary now — two paired profiles: send a boundary, the other sees it on home until the time, end early (plan 61 wrote only the sources e2e; run `e2e/sources-boundaries.spec.ts` too)
- [P3] Model prompt ignores env chips, compass values, load and anchors — src/ai/prompt.ts does not pass SupportInput.env/lowestValue/valueLow, the load (calm, focus, open thoughts) or anchor days to the on-device model (spec audit 2026-12-17)
- [P3] Scenario step actions — `brain_dump` and `expressive_writing` name thought parking and the diary only in text, `focus_timer` has no running timer; `SupportCards.svelte` needs an optional step action (open parking, open the diary, start a timer) from the scenario file
- [P3] WhatNow `onchange` prop is dead — since plan 67 the sheet never changes the entry; drop the prop (marked TEMP in `src/app/WhatNow.svelte`) and the handler `JournalEntries.svelte` passes
- [P3] Local model misses 42 of 58 scenarios (below 50% top 3) — `npm run eval:scenarios`: 96 of 138 answers invalid, mostly one reason/variant for several ids (63) or 4+ ids (14); the prompt example in `src/ai/prompt.ts` shows one entry, and the WebGPU path in `src/ai/worker.ts` has no schema-constrained decoding
- [P2] Desired state is lost on backup restore — `src/data/backup.ts` copies profile fields one by one and has no `desired` (plan 69); add it with `isDesiredState`
- [P3] `chooseDesired` lives in `Me.svelte` — plan 69 could not touch `src/app/profile-state.svelte.ts`; move it there as `patchActive({ desired })` (marked TEMP) so the roster refreshes too
- [P3] Two devices backing up with one password overwrite each other's cloud copy — `src/storage/backup-sync.ts` `upload` writes the local state without pulling first; the later device's upload drops the other's newer entries from the backup (local data stays)
- [P2] Pair-again text and stale backup hint - `src/content/locales/{en,sk}.json`: People shows restored "pair again" peers with the generic `people.pair.hint` (TEMP in `src/app/People.svelte`), needs its own EN/SK line; `data.hint.owner` still says paired people are not part of a backup (plan 73 made them travel in the encrypted backup)
- [P2] Restored pairings miss the relay - `src/sync/relay-client.ts`: the relay device key (`relayDevice:<profile>`) is not in the backup, so after a restore peers keep sending to the old phone's relay device until they get a new card; carry it or re-announce the new device to peers (see plan 77)
- [P3] Relay backup versions sealed before a password change no longer open - `src/sync/relay-backup.ts` `restoreFromRelay`: the version list offers them and a restore says "not a FeelTuner file"; mark or hide versions whose sealed `salt` differs from the account's `kdfSalt`
- [P3] Misty's glass body still sits under scrolling content — her body is drawn in the WebGL canvas (z 0); draw it in a pass above .ui (src/gfx/stage.ts) so content never overlays it
- [P3] Remaining native ranges and digit rows not on Scale - `Compass` digits, `SoundSettings` ranges, `BodyRecord` sleep hours: move to `Scale`/`Slider` look (ds-07 left them)
- [P2] Mobile e2e `private-records` fails at baseline - `e2e/private-records.spec.ts:25`: clicking the partner kind in the composer is intercepted by the Misty dock drop at 390x844
- [P3] Visual pass of journal, stats, city, what-now after design-fix-3 - Playwright MCP at 390x844 and 1440x900 not done; only e2e ran
- [P3] Body spot choice panel lists "Patrím sem" twice - `#/body` spot `ChoicePanel`: two concepts share the Slovak label; give one its own native name in `src/content/`
- [P3] Menu drawer ignores Escape when focus is outside it - `MenuDrawer.svelte` listens for keydown only on the panel (l.230); a click on the scrim area or page leaves Escape dead
- [P2] Theme or contrast picked just before a reload is lost - `src/app/theme-state.svelte.ts`: the boot paints from the localStorage mirror, then the IndexedDB read (write not yet committed) overrides it; `e2e/themes.spec.ts:17` fails on desktop
- [P3] Close the Buttons inventory in design-rules.md after ow-11..14 - write "done" with the kept exceptions once the body plans strike their lines (`.specify/design-rules.md` Buttons to the one glass)
- [P3] Offline shell test is flaky - `e2e/smoke.spec.ts:6` fails now and then (heading missing after `setOffline` + reload) and passes on rerun; the service worker precache may not be ready yet
- [P2] Devices of one account do not sync - the relay's /v1/sync change log (docs/server-api.md) is unused; only manual restore
- [P3] Home news card lags a help call - `src/app/people-news.svelte.ts`: a help call from a paired person shows on the People page but the home card only appears after a second page reload (20-30 s), found by the live partner scenario
- [P2] relay backup e2e fails on main - `e2e/relay.spec.ts:248` never shows `relay-backup-as` after submit (likely the pending-registration outcome of ec5fe66)
- [P2] Relay backup e2e fails — e2e/relay.spec.ts:246 never shows relay-backup-as after submit (login name backup against ../feeltuner-server); not caused by the finder
- [P3] Compass and "needs now" status stay readable at rest - they live in `settings` (`compassKey`, `statusKey`); move them into a sealed store like the records (rq-13 left them out)
- [P2] relay e2e 'a wiped phone restores it on first run' fails before the wipe - e2e/relay.spec.ts:260: relay-backup-as never shows misty.pond after the login (fails also on a clean tree, 2026-12-18)
- [P3] Me names the vocabulary differently from the welcome - `src/app/Me.svelte` mode chips say Adult/Child (Dospelák/Dieťa) while the welcome and `.specify/emotion-model.md` Growth say simple/complex emotions
- [P2] relay e2e fails - e2e/relay.spec.ts:246 "backup goes to the relay under a login name" expects relay-backup-as to contain misty.pond; fails on mobile and desktop, also before the drop grid
- [P2] Mixed drops blend alive - `DropDot.svelte` (two feelings in one drop): animate the share of each feeling gently and let the edge blur between them swing from the current look to a softer, more blurred one, like the backup-restore animation (owner 2026-12-19)
- [P2] Concept card header row - `ConceptCard.svelte`: the feeling picture sits on the left in the title row (where a back button would be), then the feeling title, then the X on the right; today the picture is under the title (owner 2026-12-19)
- [P2] smoke offline e2e is flaky - e2e/smoke.spec.ts:6 'loads offline after the first visit' fails on desktop in some runs (heading not found after reload offline), passes alone; themes.spec.ts also failed once under full load (2026-12-19); later the same day it failed on mobile 3 runs out of 3: after the offline reload the welcome shows again and `assets/en-*.json` fails with ERR_ABORTED (the fallback catalog is not served offline)
- [P2] Glass beads wobble too - `GlassBead.svelte` and the footer row: the non-feeling round buttons get the option drop's gentle irregular wobble (own outline, phase, period; none with reduced motion), owner 2026-12-19
- [P2] relay e2e fails alone at HEAD - `e2e/relay.spec.ts:246` never shows `relay-backup-as` after the backup submit (not caused by the study plan); check the fake relay vs the default api.feeltuner.com
- [P2] relay e2e login-name backup fails — e2e/relay.spec.ts:246 expects relay-backup-as but the relay answers 'account waits for approval' (fails before the ConfirmField change too)
- [P3] ConfirmField not yet used by AreaChips .other, Composer note input, SearchPanel .phrase, People pending name — typed-then-confirmed fields still with their own pill/button
- [P3] Cycle log robustness — CyclePage read error shows an empty log and a save then overwrites that day's record; future days can be logged; `today` is fixed at mount (src/app/CyclePage.svelte, src/data/cycle.ts)
- [P2] Design leftovers — own card/pill looks remain in FirstRun .pill, KidLog, Jar, MistyIntro, AiSettings confirm, PeopleNews .help (design-rules Inventory)
