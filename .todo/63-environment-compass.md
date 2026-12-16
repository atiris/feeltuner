# 63 - Environment chips and the values compass

Spec: `.specify/wellbeing.md` (Environment and values; rule 1).

Depends on: 61-sources-boundaries.md
Parallel: yes
Touches: `src/domain/entry.ts`, `src/domain/profile.ts`, `src/domain/compass.ts`, `src/domain/compass.test.ts`, `src/domain/insights.ts`, `src/domain/insights.test.ts`, `src/domain/support.ts`, `src/domain/support.test.ts`, `src/data/db.ts`, `src/data/backup.ts`, `src/app/kinds/DayRecord.svelte`, `src/app/Compass.svelte`, `src/app/Home.svelte`, `src/app/Me.svelte`, `src/app/MenuDrawer.svelte`, `src/app/routes.ts`, `e2e/compass.spec.ts`
Touch notes: `src/domain/entry.ts` (day data), `src/domain/profile.ts` (values, compass day, features `environment`, `compass`), new `src/domain/compass.ts` (+ test), `src/domain/insights.ts`, `src/domain/support.ts`, `src/app/kinds/DayRecord.svelte`, new `src/app/Compass.svelte`, `src/app/Home.svelte` (weekly bead), `src/app/Me.svelte`, `src/app/MenuDrawer.svelte`, backup, routes, locales, tests.

### Step 1 - Environment chips, values and the weekly compass
- [ ] Day data gains `env: ('daylight' | 'outside' | 'nature' | 'movement' | 'new_place'
      | 'screens')[]`, one tap each, no measuring; a chip row on the day record after
      the sources (plan 61). Feature `environment` (default on). Alpha: bump the DB.
- [ ] Values: a list of ~20 value ids with sk + en labels (family, health, honesty,
      freedom, growth, kindness, creativity, calm, fun, courage, faith, nature,
      learning, security, work_done_well, friendship, love, justice, independence,
      community); the profile picks 3-5 on the Me page.
- [ ] Compass record (route `#/compass`, menu: record): "Did I live in line with what
      matters to me?" a 0-9 digit per chosen value and one optional note (max 280);
      recordable any time, several per week allowed, the latest per day counts.
- [ ] Weekly reminder: the profile picks a day (default Sunday); on that day, if no
      compass record exists since the previous one, home shows a soft compass bead
      until the record or midnight; nothing counted, no streak, no notification.
      Feature `compass` (default off; kids never).
- [ ] Patterns: per env chip the district of the same day (`n of m`, 5+ days); per value
      the compass line over the weeks.
- [ ] Advice: the support input gets the env chips of the last 3 days and the lowest
      value of the last compass record; no `outside`/`nature` for 3 days adds the
      `general` reason to `walk_outside`; a value at 3 or below sets the input
      signal `valueLow` (the value id), which plan 65's `values_based_action` triggers on. Model summary:
      env ids and value ids only, never the note.
- [ ] Check: unit tests (compass validation, weekly due rule, env patterns); e2e:
      choose three values, see the bead on the chosen day (fixture clock), record the
      compass, the bead goes; Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- home`, `git diff --check`; move to
`.todo/.done/`.
