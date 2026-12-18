# ow-11 - Body: the prototype's double figure as one shared component

Owner (2026-12-18, verbatim): "Telo nie je správne, malo byť toto
file:///D:/personalspace/FeelTuner/ideas/body-marker/index.html so zdvihnutou pravou rukou
osoby ktorá je otočená chrbtom ku mne a pekne zobrazovať zvýraznené oblasti ktoré sa
vykliknú pri hoveri ... a nie toto http://127.0.0.1:5173/#/body .. Taká istá "dvojpostava"
má byť aj na paneli zapísanej emócie ktorý sa pýta "Cítiš to niekde v tele?" - samostatný
plán, ktorý to spraví dobre a všade jednotne!"

Source of truth: `D:/personalspace/feeltuner/ideas/body-marker/index.html` (outside the repo,
302 lines, edited 2026-12-18 after the first port; read it fully). Spec:
`.specify/home-and-records.md` (Body page). Today: `BodyPageFigure.svelte` +
`body-spots-geometry.ts` (an older port, no raised hand); `BodyFigure.svelte` +
`body-figure.ts` (the old single figure in `BodyMap`, journal, stats).

Depends on: ow-07-buttons-one-glass-core.md

Touches: new `src/app/BodyMarker.svelte`, `src/app/body-spots-geometry.ts` (+ test),
`src/domain/body-spots.ts`, `src/app/BodyPage.svelte`, `src/app/JournalEntries.svelte`,
`src/app/Stats.svelte`, delete `src/app/BodyPageFigure.svelte`

### Step 1 - Port the figure [opus] - done
Decisions: `BodyMarker` takes `FigureMark {spot | region, hue, amount}`; `figureMarks(marks, hue)`
(module export) gives a mark its feeling's hue, else the record's first feeling (journal), else
the figure's light. `regionSpots` (domain) lights a region-only mark; heart on the chest, `whole`
the figure's halo. Border bands come from `getBBox()` at runtime as in the prototype (the old
number parser misread H/V). A thin silhouette outline in `--icon` was added so the pale figure
reads on the light liquid. Journal and stats show the double figure also for kids (spec: "children
included"); Stats' all-families heat glows in the figure light, one family in its hue. Screenshots
(proto, app light/dark, m/d: rest, hover, hover-hand, hover-border, picked) are in
`.playwright-mcp/ow-11/` from `shots.js`; border hover lit 2 places in all runs.
- [x] Open the prototype in the Playwright MCP (skill `machine-rules`; `file:///D:/personalspace/feeltuner/ideas/body-marker/index.html`)
      at 390x844 and 1440x900, hover and click regions; screenshots to `.playwright-mcp/ow-11/proto-*.png`.
- [x] `BodyMarker.svelte`: the prototype's SVG 1:1 in shapes - both figures (back left
      "ZOZADU" with the person's raised right hand via the `raised` outline, front right
      "SPREDU"), clothing, hair, face, detail strokes, clip paths, the skin/top/pants/hair
      gradients and the `#edge` filter. Regions: port the prototype's region paths into
      `body-spots-geometry.ts` (the raised arm's five regions replace the back right arm);
      keep today's spot ids from `domain/body-spots.ts` (map the prototype's names; add
      ids only if a region has none). Ids unique per instance (`$props.id()`).
- [x] Behaviour as the prototype: hover (fine pointer) shows the `.preview` edge glow of
      the region, or of two when the pointer is in the border band (the `neighbor` rays);
      a tap picks one region or two on a border; picked regions glow (`.glow`) with the
      reveal circle (none with reduced motion); keyboard Enter/Space on a focused region.
      A marked region with feelings glows in its first feeling's hue, otherwise the
      prototype's light. Left out: double-tap group, the Celé telo/Späť/Vymazať buttons
      (the app has a whole-body mark and a marks list) - name them in `## Done`.
- [x] Themes (`.specify/themes.md`): the figure's skin, clothing and hair gradients are
      the prototype's own colours in every theme; outlines, detail strokes, the hover
      `.preview` and picked `.glow` use the theme role tokens (`--icon`, `--text`,
      `--focus`) so the figure and its highlights read on the light and the dark liquid.
- [x] Props: `marks`, `active`, `onpick(spot)`, `readonly` (no hover/tap, for journal and
      stats; a region-only mark lights all spots of its region). `BodyPage`,
      `JournalEntries`, `Stats` use it; delete `BodyPageFigure.svelte`. `BodyMap`/old
      `BodyFigure` stay until ow-14.
- [x] Checks: `npm run check`, `npx vitest run src/app src/domain`, `git diff --check`,
      `npx playwright test e2e/body.spec.ts e2e/journal.spec.ts`.

### Step 2 - Verify against the owner's words - done
- [x] Playwright MCP, 390x844 then 1440x900, in light standard and dark standard:
      `#/body` beside the prototype. A sonnet subagent compares `proto-*.png` with
      `.playwright-mcp/ow-11/app-<theme>-*.png` (rest, hover on a region, hover on a
      border, picked) and answers in text: same double figure, raised right hand of the
      person seen from behind, hover highlight as in the prototype and visible in both
      themes. Done only when it says so; fix and repeat otherwise.
Result: a sonnet subagent over all 30 captures (dark applied through Settings, not the dataset) said PASS: same double figure with the raised right hand, hover and border hover (2 regions) visible in both themes, picked glow visible; light-theme highlights are softer than the prototype (accepted, the light liquid needs the teal). Hand hover was re-captured in a fresh context (`hand-light-d.png`, `hand-dark-d.png`): the raised hand lights in both.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out
(the panel is ow-12, the record ow-14), with the reason.

## Done - 2026-12-18
Shipped: `BodyMarker.svelte`, the prototype's double figure (back with the raised right hand, front), with hover, border hover (2 regions), picked glow and keyboard; used by the body page, journal and stats; `BodyPageFigure.svelte` deleted. Verified in light and dark at 390x844 and 1440x900.
Left out: the prototype's double-tap group and the Celé telo/Späť/Vymazať buttons (the app has a whole-body mark and a marks list). The panel "Cítiš to niekde v tele?" is ow-12, the record ow-14; `BodyMap`/old `BodyFigure` stay until ow-14. Light-theme highlights are softer than the prototype's by design. Skipped tests for plan 17: none beyond the geometry test.
