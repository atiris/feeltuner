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
- [ ] Footer band and content fade; backlog line removed.
- [ ] Fear glance; home entry swap with locales (en, sk native).
- [ ] Journal tabs and column alignment.
- [ ] Playwright MCP 390x844 then 1440x900: scroll settings and journal (content under
      the band, Misty in front), home (no "other", body entry opens body), measure the
      left edges with `browser_evaluate`.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
