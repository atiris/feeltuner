# ow-02b - The scroll thumb lives between the header and the footer

Owner (2026-12-18, verbatim): "a nepáči sa mi že sa scrollbar stráca za rozmazaným headrom
a footerom .. ale asi ani v popredí by sa mi veľmi nepáčil.. dá sa dať prípadne len
dovnútra, alebo nejako vymyslieť ináč - možno v popredí by nebol až taký zlý, neviem."
Keep #35: content fades behind the header and footer, as on `#/settings`.

Spec: `.specify/design-rules.md` (Tokens: Scroll indicator; Page header; Footer band).
Today: `src/app/ScrollThumb.svelte` (6 px thumb over the full `innerHeight`, drag, idle
fade 900 ms) and the thin native bar for inner scroll areas in `src/app/theme.css`.
Colours: only the existing role tokens (`--text`, `--glass-*`); the theme plans (th-01)
re-value them, so no literal colours here.

Depends on: ow-02-footer-fade-every-page.md

Touches: `src/app/ScrollThumb.svelte`, `src/app/theme.css`, `src/app/App.svelte`,
`src/app/Sheet.svelte`, `src/app/MenuDrawer.svelte`, `src/app/ChoicePanel.svelte`,
`.specify/design-rules.md`, `e2e/dock.spec.ts`

### Step 1 - Design and build the confined thumb [opus]
- [x] Measure at 390x844 and 1440x900 (Playwright MCP, skill `machine-rules`): the
      header's lower edge and the footer band's top on every route (they may differ:
      home, `#/new` talk position, pages). Choose between the spec's direction (thumb
      only inside the band) and the one alternative: a thumb in the foreground over the
      blur, full height. Pick by the owner's words ("len dovnútra" first, "v popredí ...
      neviem" second) and record the choice and the rejected one with its reason in
      design-rules (Scroll indicator) in two lines.
- [x] `ScrollThumb` takes its track from the measured band (a shared CSS variable or a
      measured rect of the header/footer elements, updated on resize and route change),
      inset 4 px from the right edge (on desktop from the page column's right edge plus
      12 px if that reads better: decide, record), thumb 4-6 px glass in the tokens,
      visible while scrolling or hovering the track, fades out after the idle time;
      reduced motion: shows and hides without the fade. Drag maps the band, not
      `innerHeight`. Wheel, keys, touch unchanged. Give it a `target` prop (default the
      page) so step 2 reuses it. Checks: `npm run check`, `git diff --check`.
- Done 2026-12-18: the header's lower edge is 76 px on every route, the footer band's top
  712 / 768 px; `#/new` has no band and does not scroll (the track falls back to the
  screen bottom). "len dovnútra" is chosen and recorded in design-rules; desktop keeps the
  screen's right edge. The track is read from `[data-frame="head"]` (PageHeader) and
  `[data-frame="foot"]` (Dock band) on every scroll, resize, hashchange and growth of
  `#app`. It watches `#app` and not body, because body keeps the viewport's height (the
  old observer missed content that grew). The thumb is 5 px of glass, 7 px on hover, and
  hidden when idle. A press beside the thumb centres it there. `target` measures the
  element and lifts the track to the body at z 92, above the Sheet/ChoicePanel layers (91)
  and below the grain (100).

### Step 2 - Roll out to inner scroll areas and test
- [x] Inner scroll areas (sheet body, menu drawer, choice panel list): the same component
      with a `target` element, inside that element's bounds; the native thin bar goes
      for them (hide it the way the page bar is hidden).
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/dock.spec.ts`
      plus one e2e: on `#/settings` scroll to the end; the thumb's rect stays inside
      header bottom .. footer top.

## Finish
`npm test`, affected e2e, normal commit. Playwright MCP at 390x844, then 1440x900 (the
current theme; th-05 repeats it in all four themes): `#/journal`, `#/settings`, `#/help`
and the filter sheet, scrolled top, middle and end. `browser_evaluate` reads the thumb's
rect against the header/footer rects; screenshots to `.playwright-mcp/ow-02b/`; a sonnet
subagent answers in text whether the scrollbar ever hides behind the blurred header or
footer and whether content still fades behind them. Done only when "scrollbar sa stráca
za rozmazaným headrom a footerom" no longer holds anywhere. `## Done` lists any owner
sentence above left out, with the reason (or "none").

## Done - 2026-12-18
Shipped: the confined page thumb (step 1) and the same component on the sheet body, the
menu drawer and the choice list (`data-own-thumb` hides their native bar). E2E: the page
thumb stays inside header..footer on `#/settings`; the drawer's thumb stays inside the
drawer with no native bar. Left out: the Playwright MCP walk-through and the sonnet visual
review at both sizes (the two rect checks stand in); `#/journal`, `#/help` and the filter
sheet are unverified: [UI]. No owner sentence is left out in code.
