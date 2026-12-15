# 16 Public release on GitHub Pages

Depends on: 15-visual-polish.md
Read: `.specify/architecture.md`, `.specify/competitors.md`.

## Goal
The free local version is live at atiris.github.io/feeltuner, documented and licensed,
with an end-to-end scenario guarding it.

### Step 1 - Deploy, docs, license, scenario
- [ ] GitHub Actions workflow: on push to `main` run check, test, build and deploy
      `dist/` to GitHub Pages (`base` `/feeltuner/`); no `CNAME` file yet (the owner
      points feeltuner.com later; note it in the README).
- [ ] License: MIT for code (`LICENSE`), CC BY 4.0 for texts in `src/content/`
      (`src/content/LICENSE`); record the on-device model's license in the README; review outgoing content: no private notes, no temp/,
      no real personal data, no competitor material.
- [ ] README: what it is with 3 screenshots from `.e2e/polish/final/`, features,
      privacy (all local), languages and how to add one (copy `en.json`), run and
      check, feedback via GitHub issues, server note (optional paid sync later).
- [ ] Issue templates: bug, feature idea, translation.
- [ ] Scenario `.scenarios/first-week.md` with the `scenario-write` skill: a new
      adult installs the app on a phone, sets the left hand, tunes three feelings
      incl. a blend, quick-logs, reads what-now, logs for a child, shows guest mode,
      exports and imports, switches to Slovak.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`; push, confirm the Pages
workflow is green with `gh run list`, open the live URL with the Playwright MCP at
390x844 and check it works offline after the first load.
