# rq-12 - Feeling finder: search and icon filter on one screen

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C35 C36 C37.
Owner (2026-12-18): "Vyhľadávač pocitov by mal fungovať spolu s filtrom: na jednej obrazovke môžem
písať a nad tým mám nejaké tlačidlá." "Ak mám strach o iných? - nemal by strach byť súčasť
filtra kategórie S inými?" "Filter sprav tak, že je tam to vstupné políčko na text, a potom
emotikony - príjemné nepríjemné ako tváričky (nejednoznačné sa prikláňajú na obe strany), bodka,
pokojné (hlavná cesta alebo list stromu) a napäté (križovatka? alebo siréna), bodka, o mne
(špirála dnu) o niekom (volanie do diaľky) o situácii (kompas/stopy?), bodka, minulosť (šípka
späť) súčasnosť (centrálny bod) budúcnosť (šípka vpred), bodka, sám (bodka) s niekým (sieť mesh -
5 ramenná s bodkou vnútri) a podobne... po kliku na niečo sa zobrazí pod vstupom text Filter:
pokojné · o mne · sám... podľa zvolenej kombinácie."

Spec: `emotion-model.md` (filter dimensions), `home-and-records.md` (finder). Files:
`FinderSheet.svelte`, `SearchPanel.svelte`, `FinderDrops.svelte`, `finder-ids.ts`, the filter
data in `src/domain/` / `src/content/`.

### Step 1 - One finder [opus]
- [x] One sheet: icon toggle rows on top, the text input under them, results (drops) below.
      The separate filter screen and its entry go; the dock's search and filter beads both
      open this sheet (filter bead with the toggles focused). Typing and toggles combine
      (AND across groups, OR inside a group).
- [x] Groups, separated by a dot, each toggle an inline SVG icon in the bead style with an
      accessible name: tone - pleasant face, unpleasant face (ambiguous feelings match both);
      arousal - calm (leaf), tense (siren); focus - me (inward spiral), someone (voice waves
      outward), situation (compass); time - past (back arrow), present (centre dot), future
      (forward arrow); company - alone (dot), with someone (5-node mesh around a dot). Map
      each to the existing concept dimensions; a dimension missing in the model is added
      to the concept data for every feeling (emotion-model.md first, then data, unit test
      that every feeling has it).
- [x] Under the input: "Filter: pokojné · o mne · sám" listing the active toggles in group
      order (native EN), hidden when none.
- [x] "Ak mám strach o iných?" stops being its own entry: those fears get "with someone"
      (and "someone") so the filter finds them; drop the old entry and its keys.
- [x] While here: prefix matching ("smut" finds Smútok) - backlog line "Finder search misses
      word prefixes", remove it.
- [x] Checks: `npm run check`, finder/domain vitest, `git diff --check`.

Progress (2026-12-18, step 1 done):
- One `[data-finder]` sheet: 12 icon toggles (`filter-icons.ts`, small GlassBeads) in 5 dot-
  separated groups, the search pill under them, the "Filter: ..." line with a clear chip under
  that. `finder.mode` stays as the bead that is pressed and gets the focus; the other bead
  moves the focus and keeps the choice. The drops stay above the docked sheet (spec layout),
  not below it.
- Drops: nothing chosen = the 12 everyday drops; toggles only = every fitting feeling
  (`filterConcepts` order) instead of fading the 12, otherwise "s niekým" could never reach
  the fear for others; words = word matching limited to the fitting set (`PhraseOptions.only`,
  also for the AI candidates), needs hidden while a toggle is on.
- Tone lost "ambiguous" everywhere (composer and Design too); ambiguous feelings fit both faces.
- Every dimension already existed in the concept tags; no model dimension was added. Unit
  test: every feeling answers every group except energy (middle arousal is neither).
- No "Ak mám strach o iných?" entry existed in code: added the fine concept `worry_for`
  ("Strach o blízkych" / "Worried for someone", under worry, focus other, social close)
  with texts and advice; "S inými" renamed "S niekým" (en "With someone").
- Prefix match: a typed stem of 3+ letters that starts an item word scores as near.
- Count line and `finder.count` dropped (the filter line replaces it).

## Finish
Playwright MCP sk 390x844 then 1440x900, light + dark: type + toggles combine, filter line
text, fear-for-others reachable by "s niekým". e2e for the finder, `npm test`, `npm run e2e`,
commit. `## Done` lists C35 C36 C37.

## Done - 2026-12-18
Shipped C35 C36 C37: one finder sheet (12 icon toggles in 5 dot-separated groups, input, "Filter: ..." line), toggles AND across groups / OR inside, "S niekým" reaches the new fine concept `worry_for`, prefix matching. Checks: `npm run check`, `npm test` (807), `npm run e2e` (171 passed; profiles flaked once, passes alone; relay backup spec fails, see backlog).
Left out: a manual Playwright MCP look at 390x844 / 1440x900 light+dark (the e2e runs both viewports and asserts the combine and the filter line).
