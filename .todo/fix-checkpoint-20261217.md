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
- [ ] Home/Misty group: find why the heading, Misty and the home ids moved (git log of
      `src/app/` since plan 88) and whether `/#` redirects; fix the shared helper or the app.
- [ ] Relay helper line 42: scope the switch to the relay one (a test id on it if needed).
- [ ] Parking crash: reproduce in the Playwright MCP at 390x844, fix the cause in the app.
- [ ] Storage: reload and navigation races after the restore; fix app or wait correctly.
- [ ] Rerun the touched specs (`npx playwright test <specs>`), note what still fails.

### Step 2 - The rest
- [ ] Composer, settings and journal failures still open after step 1, by the rule above.
- [ ] `npx playwright test` green on both projects.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; then a checkpoint commit
`chore: checkpoint YYYY-MM-DD` whose body ends with `Checkpoint: green`; remove the
`[P2] e2e parking and storage specs fail on main` backlog line; move to `.todo/.done/`.
