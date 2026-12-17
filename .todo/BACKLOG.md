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
- [P2] Composer search panel overlaps the arc at 390x844 - with Misty centred (plan 50) the found drops sit under `src/app/SearchPanel.svelte` and intercept its filter chips, so `e2e/composer-search.spec.ts` fails on mobile; plan 52 moves the composer, check it there (plan 46, 50)
- [P3] Entry saved right after a full reload gets share level private - `defaultShare()` may read the profile before it has loaded; found by e2e that reloaded and logged at once.
- [P2] Backup import accepts only en/sk as a profile language — `src/data/backup.ts` line ~134 hardcodes the codes; use the locale registry `src/content/locales` (plan 40)
- [P3] Desktop home top row off-axis — at 1440x900 `src/app/Home.svelte` keeps the prompt and today's drops left-aligned in the column while the city and Misty are centred at the screen's middle (visual review, plan 50)
- [P2] Language switch e2e fails — `e2e/hardening.spec.ts:4` waits for a "Slovak" button in `look-settings` that no longer exists (language moved to `LanguagePicker.svelte`?); fails on main before plan 53 step 3
- [P3] Private records not bound to their place - `src/data/private-store.ts` seals without AES-GCM additional data and the `private` store is keyed by id alone, so a box can be swapped between records or a restored id can overwrite another profile's record
- [P2] journal e2e "long journal" fails on main — e2e/journal.spec.ts:67 "a long journal opens on its newest days and pages back to an old entry" fails in both projects, also without plan 55 changes
- [P2] Misty 80 px on home - design-rules.md asks for 80 px (talk position about 96); the size comes from `gfx.params.radius` (liquid params, outside plan 90 Touches), still about 108

- [P1] e2e/field.spec.ts home-city test outdated - plan 91 removed my city and the Worry drop from home; rewrite it against the journal city tab, fix e2e/firstrun.spec.ts:98, and drop the HomeCity mention in src/app/tilt.svelte.ts
- [P2] Own storage never tried live - `src/storage/` (plan 70) is built from docs only: register Google/Dropbox/OneDrive client ids in `.env.local`, then try connect, write, read, refresh and disconnect for each; open: CORS of Dropbox token/revoke endpoints, OneDrive app folder for work accounts
- [P2] Diary switch shows in kid mode - `src/app/Me.svelte` lists every FEATURES switch; `diary` is an ADULT_FEATURES one that kid mode never has (plan 59), so hide its switch there (and the diary as a RecordKind in `domain/composer.ts` would retire the Composer-local bead)
- [P1] 8 unit tests fail after the 132-concept vocabulary - face.test, composer.test (spill/arc), journal.test (searchConcepts), tune.test (gratitude, shame, loneliness) still expect the old concept set
- [P2] Browser AI forces the support schema on phrase search - `src/ai/runtime.ts` browserRuntime.ask always passes RESULT_SCHEMA as responseConstraint, so a Prompt API answer to plan 56's phrase prompt (`{ ids }`) is always invalid and falls back to word matching; carry the schema in ModelPrompt (`src/ai/prompt.ts`) and use it there
- [P2] Source tags not wired outside plan 61 Touches - AfterLog needs a sources step for mind quick logs, WhatNow.svelte must feed SupportInput.sources (recent 3 days + topPlusSources), ai/prompt.ts must send modelSources ids only
- [P2] Sources drop for mind records — composer has no "what gave/took energy" chips for mind entries (day record only); needs `logEntry` to accept `sources` (plan 61 left it out of Touches)
- [P2] e2e for Boundary now — two paired profiles: send a boundary, the other sees it on home until the time, end early (plan 61 wrote only the sources e2e; run `e2e/sources-boundaries.spec.ts` too)
- [P3] Model prompt ignores env chips and compass values — src/ai/prompt.ts does not pass SupportInput.env/lowestValue/valueLow to the on-device model
- [P3] Scenario step actions — `brain_dump` and `expressive_writing` name thought parking and the diary only in text, `focus_timer` has no running timer; `SupportCards.svelte` needs an optional step action (open parking, open the diary, start a timer) from the scenario file
- [P3] WhatNow `onchange` prop is dead — since plan 67 the sheet never changes the entry; drop the prop (marked TEMP in `src/app/WhatNow.svelte`) and the handler `JournalEntries.svelte` passes
- [P3] Local model misses 42 of 58 scenarios (below 50% top 3) — `npm run eval:scenarios`: 96 of 138 answers invalid, mostly one reason/variant for several ids (63) or 4+ ids (14); the prompt example in `src/ai/prompt.ts` shows one entry, and the WebGPU path in `src/ai/worker.ts` has no schema-constrained decoding
- [P2] Desired state is lost on backup restore — `src/data/backup.ts` copies profile fields one by one and has no `desired` (plan 69); add it with `isDesiredState`
- [P3] `chooseDesired` lives in `Me.svelte` — plan 69 could not touch `src/app/profile-state.svelte.ts`; move it there as `patchActive({ desired })` (marked TEMP) so the roster refreshes too
- [P3] Two devices backing up with one password overwrite each other's cloud copy — `src/storage/backup-sync.ts` `upload` writes the local state without pulling first; the later device's upload drops the other's newer entries from the backup (local data stays)
- [P2] Pair-again text and stale backup hint - `src/content/locales/{en,sk}.json`: People shows restored "pair again" peers with the generic `people.pair.hint` (TEMP in `src/app/People.svelte`), needs its own EN/SK line; `data.hint.owner` still says paired people are not part of a backup (plan 73 made them travel in the encrypted backup)
- [P2] Restored pairings miss the relay - `src/sync/relay-client.ts`: the relay device key (`relayDevice:<profile>`) is not in the backup, so after a restore peers keep sending to the old phone's relay device until they get a new card; carry it or re-announce the new device to peers (see plan 77)
- [P3] Relay backup versions sealed before a password change no longer open - `src/sync/relay-backup.ts` `restoreFromRelay`: the version list offers them and a restore says "not a FeelTuner file"; mark or hide versions whose sealed `salt` differs from the account's `kdfSalt`
- [P2] e2e/filter-search.spec.ts fails on main — the click on [data-finder="filter"] [data-filter="pleasant"] never becomes stable/visible (desktop and mobile)
- [P2] e2e parking and storage specs fail on main — parking.spec.ts (page crash at park-input focus) and storage.spec.ts (3 tests: execution context destroyed, storage-tap missing), same on mobile and desktop, also before the plan 93 changes
- [P2] dock e2e bead test fails — e2e/dock.spec.ts:73 filter bead opens no 'Filter' tab in the New entry dialog (fails without the magnetic change too)
- [P2] Misty under the content while scrolling — he sits behind the drops/objects on scrolled views; he should be in front, and the bottom button footer should be as opaque as the header (owner, 2026-12-17)
- [P2] Intro glow flickers — the glow around joining drops flashes and vanishes; keep the glow only around Misty and let the small drops just merge without any glow (owner, 2026-12-17; the drop merge itself is in src/app/misty-arrival.ts and src/gfx/field.ts join, the glow source not found yet)
