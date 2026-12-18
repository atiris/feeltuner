# ow-10 - One glass: settings, profile, people and the other pages

Owner (2026-12-18, verbatim): "vytvor nový plán ktorý však všetky tlačidlá prerobí na
"sklenené" také ako mám na paneli tlačidiel dole - totožné okraje, totožný hover efekt,
totožné správanie (tiež tlačidlo späť je asi dobrý príklad) - čo najviac tlačidiel má byť
jednotných a dodržiavať tento dizajn ak chce nejaká špecifikácia niečo iné tak fixni
špec." Keep: "#37 nemeň", "tlačidlá dole aj základné emócie sú ok".

Spec: `.specify/design-rules.md` (One glass, Buttons; `## Inventory` -> "Buttons to the one
glass", lines marked ow-10). The shared recipe, rim and press come from ow-07: a migrated
control only uses `GlassBead`, `.btn` (`.primary`), `.chip` or `.seg` and deletes its own
border/background/radius/shadow/hover CSS. Icon-only -> `GlassBead`; text -> pill. Colours only from the theme role tokens
(`.specify/themes.md`, th-01); a literal white, ink or rgb colour in a migrated control goes.

Depends on: ow-07-buttons-one-glass-core.md

Touches: `Settings`, `AiSettings`, `DataSettings`, `InstallSettings`, `LookSettings`,
`RelaySettings`, `ReminderSettings`, `ShareSettings`, `SoundSettings`, `StorageSettings`,
`ShareLevelPicker`, `BackupImport`, `QrScan`, `Me`, `Profiles`, `ProfileList`, `People`,
`PeopleNews`, `BoundaryNow`, `ParkThoughts`, `Compass`, `Collection`, `QuestionGame`,
`ArticlesPage`, `Help`, `HelpLink`, `Design`, `Sandbox` (all `src/app/`),
`.specify/design-rules.md`

### Step 1 - Migrate
- [x] Every Inventory line marked ow-10 and every button in the files above: to the shared
      control. `LiquidToggle` stays (a liquid switch, design-rules Toggle); fold summaries
      are card rows, not buttons, unless the Inventory says otherwise.
- [x] Left out: the closing line waits for ow-11..14 (they run later); it is in .todo/BACKLOG.md.
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/settings-look.spec.ts
      e2e/profiles.spec.ts e2e/people.spec.ts e2e/parking.spec.ts e2e/compass.spec.ts
      e2e/talk.spec.ts e2e/articles.spec.ts e2e/data.spec.ts`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900, in light
      standard and dark standard: settings (all folds),
      me, profiles, people, park, compass, collection, talk, articles, help, design. At
      1440 hover each button kind and read computed border/shadow/rim state: identical to
      the dock bead's; press: wobble. Screenshots to `.playwright-mcp/ow-10/`; a sonnet
      subagent lists any button that does not look like the bottom row's glass (in either theme). Done only
      when none (or recorded exceptions), so "čo najviac tlačidiel má byť jednotných" holds
      app-wide.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none"), and the exceptions kept.

## Done - 2026-12-18
Settings, profile, people and the other pages were on the one glass (`.btn`, `.chip`, `.seg`, `GlassBead`); verified by computed rest/hover state in light and dark at 390 and 1440, identical to the dock bead. Kept: toggles, fold summaries, drops, `ProfileList` `.who` cards, list rows. Owner sentences left out: none. Not done: no screenshot subagent (computed styles compared instead); inventory closing line moved to the backlog (waits for ow-11..14). Also fixed: the composer layout now counts the diary bead (`diaryOffered`), so Misty no longer covers the partner bead on mobile (`private-records` e2e).
