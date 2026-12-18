# ow-02 - Content disappears behind the footer row on every page, as on #/settings

Owner (2026-12-18, verbatim): "#35 by mal byť v zásade fixnutý (robil som to s codexom)
takže tam len kontrola či je to všade ok a kde nie je nech je to tak ako na stránke
/settings". #35 (`.research/requirements-check/intake-ui.md`): "obsah sa zobrazuje len medzi
nadpisom a dolným riadkom na každej stránke rovnako".

Spec: `.specify/home-and-records.md` (Page frame: footer band, `#/settings` is the
reference), `.specify/design-rules.md` (Footer band and Misty's row). Do not change the
dock beads, Misty or the rim ("tlačidlá dole ... sú ok", "#37 nemeň").

Touches: `src/app/Dock.svelte` (band only), `src/app/App.svelte`, page components that
set their own bottom padding, scroll container or z-index.

### Step 1 - Check every route against #/settings and align the others
- [ ] Load skill `machine-rules`; `npm run dev`; Playwright MCP at 390x844. Reference: on
      `#/settings` scroll so long content reaches the row; record with `browser_evaluate`
      how it fades (which element masks/blurs, its height, the scroll container, the
      bottom padding that lets the last item clear the row). Screenshot
      `.playwright-mcp/ow-02/settings.png`.
- [ ] Do the same on every route of `src/app/routes.ts` except `lab` (and `sandbox`,
      which has its own row): '', journal (3 tabs), me, people, collection, park,
      compass, profiles, new, design, body, articles (+ one article), talk, help (+ one
      topic); with enough content to scroll (log a few entries first through the app).
      A route is OK when its content fades under the band exactly like settings and its
      last item can scroll fully above the row.
- [ ] Fix each mismatch at the root (the shared frame in `App.svelte` / the band in
      `Dock.svelte` first; a page's own padding, `overflow` or `z-index` only where it
      breaks the shared frame); no per-page copies of the band.
- [ ] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/dock.spec.ts`.

### Step 2 - Verify against the owner's words
- [ ] At 390x844, then 1440x900: scroll every route above; a sonnet subagent compares
      each screenshot with `settings.png` and answers in text whether content shows
      through or between the beads. List the routes and verdicts under this step.
      Done only when "kde nie je nech je to tak ako na stránke /settings" holds on all.

## Finish
`npm test`, `npm run e2e` for the affected specs, normal commit. `## Done` lists any owner
sentence above left out, with the reason (or "none").
