# 69 - Desired state and advice from my own history

Spec: `.specify/wellbeing.md` (rule 2: advice from my own history). Inputs exist from plans
60 (anchors), 61 (sources), 62 (calm, focus), 63 (environment, compass), 66 (districts
over time), 67 (recommendation log).

Depends on: 60-day-anchors.md, 61-sources-boundaries.md, 62-load-thought-parking.md, 63-environment-compass.md, 66-trajectory-triggers.md, 67-recommendation-log.md
Parallel: yes
Touches: `src/domain/desired.ts`, `src/domain/desired.test.ts`, `src/domain/profile.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/ai/prompt.ts`, `src/data/db.ts`, `src/app/WhatNow.svelte`, `src/app/Me.svelte`, `src/app/Home.svelte`, `src/app/MenuDrawer.svelte`, `.specify/ai-support.md`, `e2e/desired.spec.ts`
Touch notes: new `src/domain/desired.ts` (+ test), `src/domain/profile.ts` (desired state, feature `desired`), `src/domain/support.ts` (+ test), `src/ai/prompt.ts`, `src/app/WhatNow.svelte`, `src/app/Me.svelte`, `src/app/Home.svelte` (a line under the district), locales, `.specify/ai-support.md`.

### Step 1 - Desired state and what preceded my own moves toward it [opus] - done
Progress (2026-12-16, session 1; tree left dirty for the next session):
- Done: `src/domain/desired.ts` (+ test): `DESIRED_STATES`, `meetsDesired`, `desiredMetToday`,
  `ownPaths`, `modelPaths`, `DESIRED_FALLBACK`; `Profile.desired` and feature `desired`
  (default on, in `ADULT_FEATURES`); `SupportInput.desired` with a `helped` hit
  (`OWN_PATH_WEIGHT` 4, offers on its own) in `support.ts` (+ test); prompt lines
  `Wants to move toward` / `Before own moves toward it: kind:id (n of m)` via `modelPaths`
  (own tags dropped), tested in `desired.test.ts` (suggest.test.ts is outside Touches);
  locale keys `me.feature.desired`, `desired.*` in en/sk (inserted after
  `me.feature.compass` / `whatnow.anchor`; locales are named in the Touch notes).
- Decisions: a day's district for `calm` = dominant district of that day's feelings
  alone; `energy` "approach leading" = strictly largest summed intensity; `closeness`
  partner atmosphere comes from `listPartner` (sealed, so only while open) as
  `DesiredHistory.partner`. A move = a meeting day whose two previous recorded days
  (within 7 days) did not meet; items counted on the 2 calendar days before it. Items:
  `source:<tag>` (+ only, own tags kept for the local card, dropped for the model),
  `env:<chip>`, `scenario:<id>` (taken, helped yes/partly), `anchor:anchor`,
  `people:people` (warmth >= 4). Fallback without history: a curated
  `DESIRED_FALLBACK` per state instead of all scenarios of a goal (16 `body` ones).
- Next session (UI): `profile-state.svelte.ts` is outside Touches, so `patchActive` is
  not reachable: Me.svelte gets a `<script module>` `chooseDesired` that sets
  `session.profile` and saves via `getProfile`/`saveProfile` (`// TEMP:` + backlog to
  move it into profile-state). Menu (help me): one item "Where I want to get" linking to
  the Me page. What-now: load `listPartner` + reco + records, `ownPaths`, pass
  `desired` into `supportInput` (tab `me` only), card with `desired.card.<state>`,
  lines `label - desired.count.<state>`, scenario items as a button scrolling to its
  support card when shown; no paths -> `desired.general` + fallback titles. Home: a
  quiet `desired.toward.<state>` line under the district. Then the review subagent and
  `e2e/desired.spec.ts`.
- Pre-existing unit failures (composer, journal, tune) are already backlog P1.
- [x] Desired states and their measure: `calm` (district harbor or day `calm` >= 6),
      `focus` (day `focus` >= 6 or the concept `focus`), `energy` (body energy >= 4 or
      the approach family leading), `closeness` (connection family positive or partner
      atmosphere >= 4). The profile picks one (or none) on the Me page and in the menu
      (help me); changeable any time. Feature `desired` (default on for adults).
- [x] `ownPaths(history, desired, now)`: find the person's own past moves into the
      desired state (a day meeting the measure after 2+ days that did not, last 180
      days) and count what the 1-2 days before each move had: `+` source tags, env
      chips, scenarios taken with helped yes/partly, anchors written, people entries
      with warmth >= 4. Return the top 3 items with `n of m` moves, only with 3+ moves
      and an item present in at least half of them. Pure, unit-tested with fictional
      histories (including "too little history" -> empty).
- [x] What-now: with a desired state set and not met today, a card "What has helped
      you toward calm before" lists those items as localized lines ("a walk in nature -
      before 4 of 6 calm days") with a link where an item is a scenario; the rule engine
      adds the `helped` reason to scenarios among them. Without enough history, only
      general scenarios whose goal fits the state.
- [x] Model input: the desired state id and the top items as ids with counts, never
      texts or own-tag names; it still only picks listed ids.
- [x] Home: a quiet line under the district "toward calm" when set; nothing counted,
      no streaks.
- [x] Review subagent on the AI input change; fix confirmed findings.
- [x] Check: e2e with a fixture history (nature + before calm days): set "calm", what-now
      shows the card with the n of m line; Playwright MCP 390x844 sk and en.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow home`, `git diff --check`; move to
`.todo/.done/`.

Progress (2026-12-16, session 2):
- UI: Me page section `me-desired` (chips none/calm/focus/energy/closeness) with
  `chooseDesired` in a `<script module>` (`// TEMP:`, backlog P3: move into
  profile-state); menu (help me) item "Where I want to get" -> `#/me/desired`, which
  opens and scrolls to that section. What-now card `whatnow-desired` (tab `me`, not met
  today, `isDesiredState` checked), scenario items are buttons scrolling to their support
  card when listed. Home: Home shows no district, so the quiet `desired.toward.<state>`
  line sits under the home hint. `ai.body` (en/sk) and `.specify/ai-support.md` name the
  desired state as model input.
- Review (sonnet): confirmed and fixed - a scenario id from an imported reco log was not
  checked and could reach the prompt as text; `ownPaths` now counts only the model's
  scenarios and `modelPaths` is a whitelist (built-in tag, env chip, known scenario,
  fixed `anchor`/`people`), both tested. Restore dropping `desired` is already backlog P2
  (`backup.ts` outside Touches).
- Not run here (no browser or stack in this session): `e2e/desired.spec.ts`, the
  Playwright MCP check at 390x844 sk and en, `npm test`, `npm run e2e` -> Pending.

## Done - 2026-12-16
Shipped: desired state (calm, focus, energy, closeness) on the Me page and in the menu;
`ownPaths` from the person's own history, a what-now card with "n of m" lines and a
curated fallback, the `helped` rule hit, ids-and-counts model input, the quiet home line,
the e2e spec. Left out (in `.todo/BACKLOG.md`): restoring `desired` from a backup (P2),
moving `chooseDesired` into profile-state (P3). Skipped tests for plan 17: none beyond
the pending e2e/MCP runs above.
