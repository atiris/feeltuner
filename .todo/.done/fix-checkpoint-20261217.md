# Fix the e2e suite for the first green checkpoint

The first full run on main (bf50805, 2026-12-17) has `npm run check` green, `npm test`
red only for plan 58b, and `npm run e2e` at 47 failed / 79 passed: 24 tests, nearly all on
both mobile and desktop. A serial rerun (`--workers=1`) fails the same, so it is not load.
Most plans since the redesign (88-93) ran e2e only for their own specs.

Rule for every failure: when the app matches `.specify/` and the test expects an old UI,
fix the test (new selector, new text, new flow); when the app is wrong (crash, missing
element the spec asks for, broken navigation), fix the app. Never loosen an assertion
to make it pass, never add `test.skip`.

Depends on: 58b-tune-large-vocabulary.md, ui-7-profile-chooser.md

The ui-1..7 plans change the welcome, home, header, settings and profile pages and update
their own specs; the failures below may have moved since - rerun first, fix what fails.

Failures (spec:line - first error):
- Home and Misty: trajectory:15 and `firstrun`:85 - Misty button "not stable" or heading
  `Home` missing; smoke:6 (sk prompt text missing), smoke:36 (`Home` heading missing),
  field:36 (`home-city` missing), way-out:3 (`home-drops` worry drop missing), whole:3
  (`goto /#/journal` interrupted by a navigation to `/#`).
- Composer: dock:73 (no `Filter` tab in the New entry dialog), filter-search:3
  (`[data-filter="pleasant"]` missing), reco-log:3 (`[data-role="confirm"]` missing),
  desired:18 and day-anchors:5 (`toPass` timeouts at line 54).
- Settings: relay 52/88/126/159/192/223/247 all fail at line 42 -
  `getByTestId('relay-settings').getByRole('switch')` resolves to 2 elements;
  hardening:4 (no `Slovak` button in `look-settings`).
- Crashes and navigation: parking:3 - `Target crashed` when `/#/park` opens (app bug
  until shown otherwise); storage:3 `page.reload` ERR_ABORTED, storage:58 execution
  context destroyed after `localStorage.setItem`, storage:101 `storage-tap` missing;
  journal:67 `import-summary` missing.

### Step 1 - Shared causes [opus]
Rerun on 0cda6dc: 27 failed (relay, hardening, journal, smoke sk already green).
- [x] Home/Misty group: the toast (bottom centre) covered Misty and the composer's
      confirm - app fix: the toast sits above Misty's row (`--dock-top`) and waits while the
      composer is open. With reduced motion / static tier Misty now steps to his place
      without the spring (liquid-interaction: still with reduced motion), so the pour click
      no longer races a moving target. `confirmEntry` waits for the close instead of a 1 s
      Done click. Home city and the way-out drop left home by owner decision (plan 91,
      home-and-records.md): the field home-city test and way-out.spec were removed (way-out
      spec conflict -> backlog). whole.spec expects the header h1 `FeelTuner – Journal`.
      day-anchors, field, way-out, whole, smoke now pass.
- [x] Relay helper line 42: already green on 0cda6dc.
- [x] Parking crash and focus: the bundled Chromium's renderer crashes on the static
      `SpeechRecognition.available()` (a bare `page.evaluate` of it crashes too), which the
      park view's dictation check calls on mount - a browser bug, not the app. The `page`
      fixture now removes speech recognition by an init script; the diary spec installs its
      own fake after it (its `noSpeech` helper is gone). park:15 focus passes with it.
- [x] Trajectory mobile and desired desktop: green on rerun after the toast/static fixes.
- [x] Storage: the wipe sets `location.hash = ''` and then reloads, so `waitForURL(/#\/?$/)`
      resolved before the reload - fixture `confirmWipe` waits for the `load` event (used in
      storage, relay and whole). storage:101 "reloaded" with `gotoSettings` to the URL it was
      already on (a same-document no-op): now `page.reload()` + `openFolds`. App unchanged.
- [x] Rerun the touched specs: parking, diary, trajectory, desired, storage, whole, relay
      all green on both projects.

### Step 2 - The rest
Full run after step 1: 10 failed / 116 passed - desired:18, dock:73, filter-search:3,
reco-log:3, smoke:6, each on both projects.
- [x] filter-search and dock:73: app bugs. The finder sheet (absolute, no z-index) sat under
      `.ui`'s layer (`z-index: 1`), so `.finder-room` took the chip taps - the sheet now has
      the dock's `z-index: 5`. The magnetic lean measured the pull from the leaning box, so a
      pointer resting on a bead flipped the pull and the bead could jitter (desktop click
      "not stable") - `magnetic.ts` measures from the rest box. dock:73 followed the old
      composer tabs: the filter/search beads now open their sheet and close it again, and
      the beads stay on `/#/help` (Dock: beads on every route).
- [x] reco-log: app fix - What now listed the cards before the history loaded and reordered
      them after; the cards now wait for the history. dock:73 desktop: app fix - the magnetic
      pull flipped every frame for a pointer resting on a bead centre (rounding noise); it now
      fades out near the centre. desired:18 and smoke:6 pass alone, they failed only under 6
      parallel WebGL workers.
- [x] `npx playwright test` green on both projects (126 passed); `workers: 4` in the config
      against load timeouts.

## Done - 2026-12-17
All e2e specs, check and unit tests green. Nothing left out.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; then a checkpoint commit
`chore: checkpoint YYYY-MM-DD` whose body ends with `Checkpoint: green`; remove the
`[P2] e2e parking and storage specs fail on main` backlog line; move to `.todo/.done/`.
