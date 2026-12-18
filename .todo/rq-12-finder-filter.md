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
- [ ] One sheet: icon toggle rows on top, the text input under them, results (drops) below.
      The separate filter screen and its entry go; the dock's search and filter beads both
      open this sheet (filter bead with the toggles focused). Typing and toggles combine
      (AND across groups, OR inside a group).
- [ ] Groups, separated by a dot, each toggle an inline SVG icon in the bead style with an
      accessible name: tone - pleasant face, unpleasant face (ambiguous feelings match both);
      arousal - calm (leaf), tense (siren); focus - me (inward spiral), someone (voice waves
      outward), situation (compass); time - past (back arrow), present (centre dot), future
      (forward arrow); company - alone (dot), with someone (5-node mesh around a dot). Map
      each to the existing concept dimensions; a dimension missing in the model is added
      to the concept data for every feeling (emotion-model.md first, then data, unit test
      that every feeling has it).
- [ ] Under the input: "Filter: pokojné · o mne · sám" listing the active toggles in group
      order (native EN), hidden when none.
- [ ] "Ak mám strach o iných?" stops being its own entry: those fears get "with someone"
      (and "someone") so the filter finds them; drop the old entry and its keys.
- [ ] While here: prefix matching ("smut" finds Smútok) - backlog line "Finder search misses
      word prefixes", remove it.
- [ ] Checks: `npm run check`, finder/domain vitest, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900, light + dark: type + toggles combine, filter line
text, fear-for-others reachable by "s niekým". e2e for the finder, `npm test`, `npm run e2e`,
commit. `## Done` lists C35 C36 C37.
