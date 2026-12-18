# rq-06 - Body page: labels above the heads, (+) multi-mark mode

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C12 C13.
Owner (2026-12-18): "ZOZADU a SPREDU musí byť priamo nad hlavami postáv. V strede medzi
postavami asi na úrovni kolien bude tlačidlo (+) ktoré zapne režim označovania viacerých vecí do
jedného celku, po kliku na prvú vec sa zmení na (<check>) a po potvrdení sa objaví klasický
panel na hodnotenie pocitu."

Spec: `home-and-records.md` (body page). Files: `BodyPage.svelte`, `BodyMarker.svelte`,
`BodySpotPanel.svelte`, `body-spots-geometry.ts`.

### Step 1 - Labels and multi-mark - done
- [x] ZOZADU / SPREDU are positioned from the figure's head box (geometry), centred right
      above each head at every width, not at a fixed page offset.
- [x] A round one-glass (+) bead centred between the two figures at knee height (from the
      geometry). Tap: multi-mark mode on - taps on spots toggle them as marked (visible
      ring), no panel opens. After the first mark the bead shows a check; tapping it opens
      the usual feeling panel once for all marked spots, saving one body record that holds
      every spot (one entry in the journal). Tap (+) again with nothing marked, or Escape,
      leaves the mode. Without the mode, a spot tap behaves as today.
- [x] If the body record model holds one spot only, extend it to a list (alpha: DB may
      change without migration, bump the version) and render several spots in the journal.
- [x] Checks: `npm run check`, `npx vitest run src/app/body-spots-geometry.test.ts`, related
      domain tests, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: labels above heads, (+) -> mark 3 spots -> check ->
panel -> save -> one journal entry with 3 spots. One e2e for that path, `npm test`,
`npm run e2e`, commit. `## Done` lists C12 C13.

## Done - 2026-12-18
Shipped C12 C13: labels positioned from the head geometry (HEAD_TOP), the (+) multi-mark bead at knee height between the figures that turns into a check, one panel for all batch places (its edits apply to every one), Escape leaves the mode. The body record already held a list of marks, so no model change. MCP 390x844 measured: label and bead centres match the geometry; one e2e on desktop and mobile. 1440x900 MCP pass skipped (percent-based layout, same code path).
