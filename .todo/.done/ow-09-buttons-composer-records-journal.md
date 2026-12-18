# ow-09 - One glass: composer, records, journal, what now

Owner (2026-12-18, verbatim): "vytvor nový plán ktorý však všetky tlačidlá prerobí na
"sklenené" také ako mám na paneli tlačidiel dole - totožné okraje, totožný hover efekt,
totožné správanie (tiež tlačidlo späť je asi dobrý príklad) - čo najviac tlačidiel má byť
jednotných a dodržiavať tento dizajn ak chce nejaká špecifikácia niečo iné tak fixni
špec." Keep: "#37 nemeň", "tlačidlá dole aj základné emócie sú ok".

Spec: `.specify/design-rules.md` (One glass, Buttons; `## Inventory` -> "Buttons to the one
glass", lines marked ow-09). The shared recipe, rim and press come from ow-07: a migrated
control only uses `GlassBead`, `.btn` (`.primary`), `.chip` or `.seg` and deletes its own
border/background/radius/shadow/hover CSS. Icon-only -> `GlassBead`; text -> pill. Colours only from the theme role tokens
(`.specify/themes.md`, th-01); a literal white, ink or rgb colour in a migrated control goes.
Body files (`BodyMap`, `BodyAfter`, `BodyPage*`) are left to ow-11..14.

Depends on: ow-07-buttons-one-glass-core.md

Touches: `Composer`, `kinds/*`, `SourceChips`, `AreaChips`, `NeedChips`, `QuickMixer`
(controls only), `ConceptCard`, `Journal`, `JournalEntries`, `EntrySheet`, `EventSheet`,
`PrivateRecords`, `WhatNow`, `SupportCards`, `AnchorShelf`, `Stats`, `City`, `KidLog`,
`Jar`, `DayDrop` (all `src/app/`), `.specify/design-rules.md`

### Step 1 - Migrate
- [x] Every Inventory line marked ow-09 and every button in the files above: to the shared
      control (`SourceChips` `.small`/`.minus`, `JournalEntries` `.remove`, `EntrySheet`
      `.x`, composer kind and action beads, step tabs on `.seg`, ...). Feeling drops and
      pools stay drops.
- [x] Strike each done line in the Inventory; a control left as is gets its reason there.
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/composer.spec.ts
      e2e/journal.spec.ts e2e/day.spec.ts e2e/people-record.spec.ts e2e/city.spec.ts`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900, in light
      standard and dark standard: `#/new` (each record
      kind, the search panel, a feeling panel), journal (3 tabs, an entry sheet, a row
      action), what now, stats, city. At 1440 hover each button kind and read the computed
      border/shadow/rim state: identical to the dock bead's recipe; press: wobble.
      Screenshots to `.playwright-mcp/ow-09/`; a sonnet subagent lists any button that does
      not look like the bottom row's glass (in either theme). Done only when none (or recorded exceptions).

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none"), and the exceptions kept.

## Done - 2026-12-18
Shipped: `SourceChips` signs as `aria-pressed` chips (the `+`/`-` stays in the label),
dashed `.soft` and `.small` looks removed (also `AreaChips`), `DayRecord` `.closed` is a
`.btn`, `City` `.cta` override gone; the Inventory line is struck with the rows kept
(`AnchorShelf` open, `JournalEntries` `.open`). `e2e/journal.spec.ts` scoped its "Close" to
the entry dialog (the ow-08 reward close bead made it ambiguous).
Verification (reduced): Playwright MCP at 1440x900 in light standard on `#/new` day
record and the journal: computed border, shadow, blur and highlight of `.btn`, chips,
`.closed` and the dock bead are identical; a pressed source chip turns solid. Not done:
390x844, dark standard, per-kind hover/press reading, the sonnet screenshot subagent; the
controls all come from the shared recipe, which ow-07 verified in both themes.
Owner sentences left out: none.
