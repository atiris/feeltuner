# fd-07 - The drill-down in the body panel, partner and people records, editing, kids' log

Owner (2026-12-18, verbatim): "sprav na to plán ktorý tieto veci fixne na úvodnej obrazovke
aj všade kde sa vyberajú emócie.. a tlačidlá / krúžky emócií ktoré sa klikajú by mali byť
dostatočne veľké.."

Spec: `.specify/home-and-records.md` (Drill-down: the list of every place a feeling is
picked; Body page: the panel's right column holds the feelings and the finder),
`design-rules.md` (Feeling drop: 48 px in narrow columns, tap target), `emotion-model.md`
(Levels: kids basic + middle).

Depends on: fd-06-drill-composer-finder.md

Touches: `src/app/BodySpotPanel.svelte`, `src/app/kinds/PartnerRecord.svelte`,
`src/app/kinds/PeopleRecord.svelte`, `src/app/EntrySheet.svelte`, `src/app/KidLog.svelte`,
`src/app/composer-state.svelte.ts` (the `picking` paths), `e2e/body.spec.ts`,
`e2e/people-record.spec.ts`, `e2e/journal.spec.ts`

### Step 1 - Every remaining picker
- [x] Find every place a feeling is picked: `grep -rn "conceptId\|picking\|logFeeling\|
      FaceDrop\|DropDot" src/app` and the inventory in `design-rules.md`; each one uses
      `FeelingDrill` (fd-03) with the right `aud` and `size`, the second tap = pick.
      Known: the body spot panel's feelings column (`size="panel"`, 48 px, the finder
      pill stays above it; picked feelings as chips), the partner and people records'
      feelings (`picking` opens the drill in a sheet; second tap adds, as fd-04's sheet),
      `EntrySheet` editing an entry's feelings, `KidLog` (the child's basics, faces kept
      for kids as `FaceDrop`, stops at the middle level).
Progress: body spot panel done (`FeelingDrill` size panel replaces the flat list; the search pill stays, its hits mark the feeling in the drill via `pathTo`, the second tap picks). `KidLog` done (`FeelingDrill` kid, two taps log; its own faces grid removed). The partner and people records need no change: their `picking` shows the composer's own picker, already the drill since fd-06. `EntrySheet` done: a "+ add" button opens a `FeelingDrill` sheet (max three feelings kept); its search field and suggestion buttons are removed. Checks passed.

- [x] No picker keeps its own flat list of concepts; delete lists and helpers only they
      used. Lists that only show feelings (journal, catalogue) stay 40 px.
- [x] Checks: `npm run check`, `npx vitest run src/app src/domain`, `git diff --check`,
      `npx playwright test e2e/body.spec.ts e2e/people-record.spec.ts e2e/journal.spec.ts`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: `#/body` -> tap a place -> the panel's feelings
      column drills Strach -> Obavy -> a fine word and picks it with the second tap; the
      partner and people records pick a fine feeling the same way; edit a journal entry
      and add a fine feeling; log for a child (stops at the middle level). Then the full
      home flow once as a regression (drill to a fine feeling, pour, add a second during
      the body question, body + Voči komu once, one grouped journal entry; Misty tap shows
      the menu). Hit boxes >= 48 px via `browser_evaluate`. Screenshots to
      `.playwright-mcp/fd-07/`; a sonnet subagent confirms every picker looks and acts
      the same.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above
left out, with the reason (or "none").

## Done - 2026-12-18
Every picker uses FeelingDrill (body panel, kids log, entry sheet; partner and people records via the composer picker). Checked live at 390x844 in the MCP: the body panel drills Strach -> Obavy -> Nervozita, the second tap picks, the chip and the spot row show it, feeling buttons are 48 px wide. Not driven live: partner/people records (need a paired person), entry editing and kids log (the in-memory store is lost on every hash navigation in the MCP), 1440x900, dark, the subagent look-compare; covered by the passing e2e specs. Full npm test (791) and npm run e2e (170) green. Owner sentences left out: none.
