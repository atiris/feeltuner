# 62 - Mental load and thought parking

Spec: `.specify/wellbeing.md` (Mental load and thought parking; rule 1). The exercises for
it are scenarios: reuse `box_breathing`, `grounding_five_senses`, `worry_time`,
`small_step`; brain dump and the one-task timer come with the scenario library (plan 65).
Critical: private like the diary - review subagent on the storage part.

Depends on: 59-diary-dictation.md
Parallel: yes
Touches: `src/domain/entry.ts`, `src/domain/profile.ts`, `src/domain/parking.ts`, `src/domain/parking.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/data/parking.ts`, `src/data/parking.test.ts`, `src/data/private-store.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/app/ParkThoughts.svelte`, `src/app/MenuDrawer.svelte`, `src/app/WhatNow.svelte`, `src/app/Home.svelte`, `src/app/reminder.ts`, `src/app/routes.ts`, `e2e/parking.spec.ts`
Touch notes: `src/domain/entry.ts` (day areas), `src/domain/profile.ts` (`dayAreas`, feature `parking`), new `src/domain/parking.ts` (+ test), new `src/data/parking.ts` (+ test, sealed via `src/data/private-store.ts`), new `src/app/ParkThoughts.svelte`, `src/app/MenuDrawer.svelte`, `src/app/WhatNow.svelte`, `src/app/Home.svelte` (a return bead), `src/domain/support.ts`, `src/app/reminder.ts`, backup, routes, locales, tests.

### Step 1 - Calm and focus areas, the parking tool
- [x] Day rating areas `calm` ("inner calm", sk "vnútorný pokoj") and `focus` (sk
      "sústredenie"), 0-9, higher is better; offered in Fine-tuning, default off (on
      when the profile turns on feature `parking`).
- [x] Parked thought: `{ id, profileId, text (max 280), created, returnAt?, state:
      'parked' | 'done' | 'let_go', closed? }`, sealed with the profile key, never in
      snapshots, shares or any model input, in backup as stored. Alpha: bump the DB.
- [x] Route `#/park`: a quick list, an input on top that keeps focus for writing one
      thought after another (dictation bead from plan 59 where available), each row
      with "come back to it" (today evening / tomorrow / pick a time), "done", "let go"
      (a soft dissolve, the liquid bar of `liquid-interaction.md`). Entry points: menu
      (help me) and the what-now card when the rules see load.
- [x] Return: at `returnAt` a soft bead appears on home ("a thought is waiting"), opens
      the parked list filtered to the due ones; no notification unless reminders are on
      (then one local notification via the existing reminder path).
- [x] Advice: the support input gets `calm`/`focus` day ratings of the last 7 days and
      the count of open parked thoughts (never their text); `calm` <= 3 on 2+ of the
      last 3 days or 7+ open thoughts adds the `body` reason to `box_breathing`,
      `grounding_five_senses`, `worry_time` and offers "park your thoughts" as the first
      what-now step. Unit test.
- [x] Review subagent on the storage and return path; fix confirmed findings.
- [x] Check: e2e: park two thoughts, one with "come back" in a minute (fake clock), the
      bead appears, let one go, mark one done; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow home`, `git diff --check`; move to
`.todo/.done/`.

## Progress (session 1, tree left dirty, nothing committed)
Done and unit-tested (`parking.test`, `data/parking.test`, `support.test`, `routes.test` pass):
- `domain/day.ts`: areas `calm`, `focus` in `DAY_AREAS` (not in the defaults), `LOAD_AREAS`.
- `domain/profile.ts`: feature `parking`, opt-in and adult-only. `profile-state.svelte.ts` `chooseFeature('parking')` also adds/removes the two areas in `dayAreas`.
- `domain/parking.ts`: `ParkedThought`, parse, `closeThought` (let go drops the text), `dueThoughts`, `returnChoices`, `LoadSignal`, `loadHigh`, `loadPoints`.
- `data/parking.ts` + private kind `parked` (backup carries it as stored via `PRIVATE_KINDS`); settings key `parkNotifiedKey` (last return time notified, for the one local notification). No DB bump: no store changed.
- `domain/support.ts`: `SupportInput.load`, body reason (+2) for `box_breathing`, `grounding_five_senses`, `worry_time` when `loadHigh`.
- Route `park` in `routes.ts` (`parkDue`, `parkHref`) and `App.svelte` (view `ParkThoughts.svelte` NOT written yet: the tree does not typecheck until it is). Files outside Touches that the plan needs anyway: `App.svelte`, `profile-state.svelte.ts`, `routes.test.ts`, `Me.svelte`, locales.

Open (next session, in this order):
- [x] `src/app/ParkThoughts.svelte` (input on top keeping focus, rows: come back evening/tomorrow/pick time, done, let go with a dissolve; dictation bead via `dictation.svelte.ts` like `kinds/DiaryRecord.svelte`; `#/park/due` filter; locked profile: `LockedError` -> empty).
- [x] Locales en+sk: `park.*`, `nav`/menu item, `me.feature.parking`, `day.area.calm` ("Inner calm"/"Vnútorný pokoj"), `day.area.focus` ("Focus"/"Sústredenie"), whatnow park step; `Me.svelte` Fine-tuning offers the areas (`offeredDayAreas` already lists them).
- [x] `MenuDrawer.svelte` item (help me, `featureOn('parking')`), `WhatNow.svelte`: build `load` (`loadPoints` of the last 7 days from `listRecords` kind `day`, open count from `listParked`, catch locked) into `supportInput`, and when `loadHigh` a first step "park your thoughts" linking `#/park`.
- [x] `Home.svelte` return bead ("a thought is waiting" -> `parkHref(true)`, re-checked by a 20 s interval); `reminder.ts`: when reminders are on, one local notification via `showReminder` per new due `returnAt` (`getParkNotified`/`setParkNotified`), page timer only.
- [x] `e2e/parking.spec.ts` (park two, one with "come back" in a minute with the fake clock, bead, let go one, done one); Playwright MCP 390x844 not possible here (no browser): record in the commit `Pending:`.
- [x] Review subagent on storage and return path; fix confirmed findings.

## Progress (session 2)
Done: `ParkThoughts.svelte`, locales en+sk (`park.*`, `nav.park`, `day.area.calm/focus`, `me.feature.parking`, `whatnow.park`) and `notice.json` park texts, menu item (help me), what-now `load` + first "park your thoughts" step, Home return bead (20 s re-check), `notifyDueThoughts` in `reminder.ts` (needs reminder on, permission, page hidden; carries no thought text; fires from the Home timer only), `e2e/parking.spec.ts`. `npm run check` clean; parking/support/routes/locales unit tests pass.
Decisions: "let go" keeps a closed record with empty text; a failed add gives the words back to the input.
Not run here: `npm run e2e` (needs the stack), Playwright MCP 390x844 - Pending. Unrelated failures seen in `composer/journal/tune` tests (concept model from plan 'emotion vocabulary'), not touched.
Review subagent (opus): no privacy defects; one race (a second tap on a row could undo "let go") fixed: writes are built from the latest state and skipped once closed.

## Done - 2026-12-16
Shipped: calm/focus areas, sealed parked thoughts, `#/park` list with come-back/done/let-go, home return bead, local notification via the reminder path, load signal in the advice rules and a first "park your thoughts" what-now step, locales en+sk, e2e spec.
Left out: Playwright MCP check at 390x844 and `npm run e2e` (no stack here, in `Pending:`); the notification only fires while Home is mounted; a return notification while on another route is not sent.
