# fd-04 - Group: more feelings during "Cítiš to niekde v tele?", body and person once

Owner (2026-12-18, verbatim): "tiež keď vleje jednu tak môže ešte v tom momente ako sa ho
spýta na to kde to cíti pridať aj vždy ďalšiu emóciu do skupiny a až potom pre nich
spoločne definovať kde to cíti a voči komu.."

Spec: `.specify/home-and-records.md` (Group: one `mind` entry, up to five feelings, the
"+ Ďalší pocit" sheet, then "Voči komu?" with the life areas; Body page: one body
component everywhere), `design-rules.md` (Feeling drop 48 px in narrow places, Sheet).
Built pieces: `FeelingDrill` (fd-03), `BodyAfter` with the double figure and
`BodySpotPanel` (ow-14), `AreaAfter`, `quick-log.ts` `logEntry`.

Depends on: fd-03-drill-home.md, ow-14-body-in-feeling-record.md

Touches: `src/app/AfterLog.svelte`, `src/app/BodyAfter.svelte`, `src/app/AreaAfter.svelte`,
`src/app/HomeDrops.svelte`, `src/app/KidLog.svelte` (after-steps only), new
`src/app/FeelingGroup.svelte`, `src/app/quick-log.ts`, `src/content/locales/{en,sk}.json`,
`e2e/home.spec.ts`, `e2e/journal.spec.ts`

### Step 1 - The group
- [ ] `FeelingGroup.svelte` above the body figure in `BodyAfter`: the entry's feelings as
      48 px drops with labels (a tap on one removes it while two or more remain; aria
      "Odobrať <pocit>"), and a secondary pill "+ Ďalší pocit" / "+ Another feeling"
      (hidden at five) that opens a sheet with `FeelingDrill` (`size="panel"`, the same
      `aud`); its second tap appends the feeling (default intensity), pours its colour
      into Misty and closes the sheet. A feeling already in the group is not added twice.
- [ ] Every change rewrites the one saved entry the way `BodyAfter` rewrites body marks
      today (same save path, no second reward, undo still removes the whole entry);
      Misty's colour follows `moodOf` of all feelings. The body panel's feelings column
      pre-picks every group feeling.
- [ ] After the body step, `AreaAfter` asks "Voči komu?" / "Towards whom?" (rename its
      heading key; kid: the kid areas) once for the group; then the share/offer steps as
      today. Home's drill returns to the basics when the steps end.
- [ ] `KidLog` (logging for a child) uses the same group and steps.
- [ ] Checks: `npm run check`, `npx vitest run src/app src/domain`, `git diff --check`,
      `npx playwright test e2e/home.spec.ts e2e/journal.spec.ts` (one new e2e: two
      feelings, one body mark, one area -> one journal entry).

### Step 2 - Verify against the owner's words
- [ ] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844, as a real user: drill Smútok -> Skleslosť ->
      Prázdnota, second tap pours; during "Cítiš to niekde v tele?" tap "+ Ďalší pocit",
      drill Strach -> Obavy -> a fine word, second tap adds it; mark the chest once;
      "Voči komu?" Partner; the journal shows one entry with both feelings, the chest
      mark and Partner. Basic-only: double tap Hnev -> the body question at once. A child
      profile: the drill stops at the middle level, the group works. Screenshots to
      `.playwright-mcp/fd-04/`; a sonnet subagent confirms the group sits above the
      figure without covering it at 390 px.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").
