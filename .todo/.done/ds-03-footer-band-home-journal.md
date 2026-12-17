# DS 03 - Footer band, faster fear, home body entry, journal tabs and width

Owner, 2026-12-17. Spec: `.specify/home-and-records.md` (Home, Page frame),
`.specify/design-rules.md` (Components: tabs, footer band).

Depends on: ds-02-filter-and-stray-drops.md

## Decisions
- Footer band on every route (settings is where the owner saw it): Misty's bead row
  sits on its own band, as opaque as the header's band, full width, with the safe-area
  inset; the page content scrolls under it and fades out under its top edge like under
  the header. Misty and the beads are always in front (fixes backlog "Misty under the
  content while scrolling", folded from the backlog by ds-01). One place: `src/app/Dock.svelte` /
  `App.svelte` frame, not per page; pages lose their own bottom padding hacks.
- Fear glance faster: the highlight darts left and right quickly (about 1.2 s cycle of
  two quick looks, then a pause, every 3-4 s), still subtle. Where the family
  animations live (`HomeDrops.svelte` / `drop-style.ts`).
- Folded from the backlog (ds-01): `e2e/field.spec.ts` home-city test is outdated since
  plan 91 removed my city and the Worry drop from home; rewrite it against the journal
  city tab, fix `e2e/firstrun.spec.ts:98`, drop the HomeCity mention in
  `src/app/tilt.svelte.ts`.
- Home: remove "Iný pocit alebo záznam" (`home.other` in every locale and its button);
  add under the five drops a white text button "Telesné prejavy" / "Body signals"
  (new key `home.body`). Until `ds-10-body-page.md` adds `#/body` it opens the composer
  with the `body` record type chosen; `ds-10` repoints it.
- `#/journal` tabs Zápisy / Štatistiky / Mesto: the segmented pill track of
  `design-rules.md` (no underline). The journal content column has the header's width
  and left edge: the back bead's left edge = the tab track's and the panels' left edge,
  at 390 and 1440. Fix it in the shared frame so every page gets it; check settings,
  help, profile pages too.

### Step 1 - Implement and check
- [x] Footer band: `.band` in `Dock.svelte` (z 4, blur, fade upward) with a hole at Misty's
      position so her glass stays sharp; content still draws over her body as before (second
      canvas pass left out, in BACKLOG). Finding that led here: Misty's glass body
      is drawn in the WebGL canvas (z 0) below `.ui` (z 1), only her face and the beads are
      DOM in `Dock.svelte` (z 5). A blurred band over the content (z 2-4) would also blur
      her body, and a mask on `main`/`.ui` would clip the fixed `City`/`Sheet` children.
      Pick: fade the content under the row by a mask on a non-fixed wrapper per page, or
      draw Misty's body in a canvas above `.ui` (`stage.ts` drop pass), then the band.
- [x] Fear glance (3.6 s cycle: two quick looks, then a pause); home entry swap: `home.other`
      replaced by `home.body` (en "Body signals", sk "Telesné prejavy"), opens the composer on
      the body kind via `openBodyRecord`; `e2e/home.spec.ts` follows. The folded e2e/tilt items
      were already gone.
- [x] Journal tabs are the `.seg` pill track; desktop `main` max-width now adds its padding so
      the back bead, tabs and panels share the left edge (298 at 1440, 16 at 390; city 18).
- [x] Playwright MCP measured edges on journal, city, settings and help at both sizes and
      the body entry opening the composer. Scroll check under the band stays with the band.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: footer band, faster fear glance, body entry, journal pill tabs and shared left edge. Left out: Misty drawn above the content (needs a second WebGL pass), put in BACKLOG.
