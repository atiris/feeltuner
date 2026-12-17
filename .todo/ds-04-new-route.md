# DS 04 - The composer as the route #/new

Owner, 2026-12-17: tapping Misty should show something like `/new` in the URL, with the
same header type, a title and a style like the other pages. Spec:
`.specify/home-and-records.md` (The talk position and the composer, Page frame).

Depends on: ds-03-footer-band-home-journal.md

## Decisions
- Route `new` in `src/app/routes.ts` (`#/new`, optional `#/new/<kind>` for a preset
  record type, e.g. `#/new/body` until the body page exists). `parseHash`, tests in
  `routes.test.ts`.
- Opening the composer anywhere (Misty tap, `N` shortcut, menu "new entry", home body
  entry, finder drop tap) navigates to `#/new[/<kind>]`; the composer's open state is
  derived from the route, not a separate flag (`composer-state.svelte.ts`), so there is
  one source of truth.
- Header `FeelTuner – <title>`, title per record type: mind "Nový záznam" / "New
  entry", body "Telo" / "Body", partner, intimate, people, day, diary (new locale keys
  `new.title.<kind>`). The back bead, the composer's Cancel and the browser's back
  return to the route it was opened from (`history.back()` when it came from inside the
  app, home otherwise); saving returns the same way.
- Everything the composer does today stays (talk position, picker, mixer, types row).
- Way-out feeling (`emotion-model.md`, changed by ds-01): the picker's first layer always
  shows the way-out feeling of the profile's latest negative main feeling (kid: `calm`
  when it is not core); use `suggestConcepts` in `src/domain/journal.ts` or delete it.
- Folded from the backlog (ds-01): the composer search panel overlaps the arc at
  390x844 (`SearchPanel.svelte`, `e2e/composer-search.spec.ts` fails on mobile); fix it
  in the page layout of `#/new`.
- e2e: tap Misty -> URL `#/new`, header title; browser back -> home; `N` on journal ->
  `#/new`, back -> journal.

### Step 1 - Route and wiring
- [ ] Route, state derived from it, every opener, titles, back behaviour, e2e.
- [ ] Playwright MCP 390x844 and 1440x900: open from home, journal and the menu;
      header looks like other pages; back paths.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.
