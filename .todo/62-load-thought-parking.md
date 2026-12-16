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
- [ ] Day rating areas `calm` ("inner calm", sk "vnútorný pokoj") and `focus` (sk
      "sústredenie"), 0-9, higher is better; offered in Fine-tuning, default off (on
      when the profile turns on feature `parking`).
- [ ] Parked thought: `{ id, profileId, text (max 280), created, returnAt?, state:
      'parked' | 'done' | 'let_go', closed? }`, sealed with the profile key, never in
      snapshots, shares or any model input, in backup as stored. Alpha: bump the DB.
- [ ] Route `#/park`: a quick list, an input on top that keeps focus for writing one
      thought after another (dictation bead from plan 59 where available), each row
      with "come back to it" (today evening / tomorrow / pick a time), "done", "let go"
      (a soft dissolve, the liquid bar of `liquid-interaction.md`). Entry points: menu
      (help me) and the what-now card when the rules see load.
- [ ] Return: at `returnAt` a soft bead appears on home ("a thought is waiting"), opens
      the parked list filtered to the due ones; no notification unless reminders are on
      (then one local notification via the existing reminder path).
- [ ] Advice: the support input gets `calm`/`focus` day ratings of the last 7 days and
      the count of open parked thoughts (never their text); `calm` <= 3 on 2+ of the
      last 3 days or 7+ open thoughts adds the `body` reason to `box_breathing`,
      `grounding_five_senses`, `worry_time` and offers "park your thoughts" as the first
      what-now step. Unit test.
- [ ] Review subagent on the storage and return path; fix confirmed findings.
- [ ] Check: e2e: park two thoughts, one with "come back" in a minute (fake clock), the
      bead appears, let one go, mark one done; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- whatnow home`, `git diff --check`; move to
`.todo/.done/`.
