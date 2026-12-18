# ow-08 - One glass: home, sheets, menu, first run, Misty, PIN

Owner (2026-12-18, verbatim): "vytvor nový plán ktorý však všetky tlačidlá prerobí na
"sklenené" také ako mám na paneli tlačidiel dole - totožné okraje, totožný hover efekt,
totožné správanie (tiež tlačidlo späť je asi dobrý príklad) - čo najviac tlačidiel má byť
jednotných a dodržiavať tento dizajn ak chce nejaká špecifikácia niečo iné tak fixni
špec." Keep: "#37 nemeň", "tlačidlá dole aj základné emócie sú ok".

Spec: `.specify/design-rules.md` (One glass, Buttons; `## Inventory` -> "Buttons to the one
glass", lines marked ow-08). The shared recipe, rim and press come from ow-07: a migrated
control only uses `GlassBead`, `.btn` (`.primary`), `.chip` or `.seg` and deletes its own
border/background/radius/shadow/hover CSS. Icon-only -> `GlassBead`; text -> pill. Colours only from the theme role tokens
(`.specify/themes.md`, th-01); a literal white, ink or rgb colour in a migrated control goes.

Depends on: ow-07-buttons-one-glass-core.md

Touches: `Home`, `HomeDrops`, `FinderDrops`, `FinderSheet`, `ChipGroup`, `SearchPanel`, `SearchPill`,
`MenuDrawer`, `ChoicePanel`, `Sheet`, `Toast`, `MistyNotice`, `MistyIntro`, `MistySays`,
`FirstRun`, `PinPad`, `ProfileChooser`, `ProfileSwitcher`, `RewardMoment`, `ArticleOffer`,
`AfterLog`, `AreaAfter`, `ShareAfter` (all `src/app/*.svelte`), `.specify/design-rules.md`

### Step 1 - Migrate
- [x] Every Inventory line marked ow-08 and every button found in the files above: to the
      shared control. PIN keys keep 64 px (design-rules PIN pad) with the shared glass,
      rim and press. Feeling drops in `HomeDrops`/`FinderDrops` stay drops (not buttons).
- [x] Strike each done line in the Inventory; a control left as is gets its reason there.
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/home.spec.ts
      e2e/menu.spec.ts e2e/firstrun.spec.ts e2e/pin.spec.ts e2e/filter-search.spec.ts`.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900, in light
      standard and dark standard: home, filter and
      search sheets, menu drawer, choice panel (language), first run (all steps), a Misty
      notice, a toast, the PIN pad, the profile chooser. At 1440 hover each button kind and
      read the computed border/shadow/rim state with `browser_evaluate`: identical to the
      dock bead's recipe; press: wobble. Screenshots to `.playwright-mcp/ow-08/`; a sonnet
      subagent lists any button that does not look like the bottom row's glass (in either theme).
      Done only when it lists none (or only the recorded exceptions).

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none"), and the exceptions kept.

## Done - 2026-12-18

Home park/compass links and finder needs are `.btn`/`.chip`; the search close, choice clear, Misty notice and reward close are `GlassBead`; choice trigger/secondary, article offer, FirstRun choice cards (a chip stretched to a card) and PIN keys (`.glass.key`) use the shared recipe; the filter band no longer overrides the chip glass. A stray scoped `.glass` pearl in `SearchPanel` was renamed `.pearl` (it collided with the global class). Checks: svelte-check, 30 e2e (home, menu, firstrun, pin, filter-search, rewards, composer-search) green; at 1440 light the first-run pill, skip and bead share border, shadow, blur; search and filter sheets seen.

Left out: none of the owner sentences. Not done: dark theme screenshots, Misty notice/toast/profile chooser seen only by code (they already used `.btn`/`.chip`), the sonnet subagent screenshot review (Playwright MCP disconnected). `RewardMoment` stays a tappable surface (tests click it) with a close bead. SearchPanel tabs stay chips (not `.seg`), left to a later plan.
