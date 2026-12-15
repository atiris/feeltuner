# 16 Public release on GitHub Pages at feeltuner.com

Depends on: 15-visual-polish.md
Read: `.specify/architecture.md`, `.specify/competitors.md`.

## Goal
The free local version is live at https://feeltuner.com, documented and licensed,
with an end-to-end scenario guarding it. From here on every push to `main` deploys.

### Step 1 - Deploy, docs, license, scenario
- [ ] Custom domain: the owner already pointed feeltuner.com at GitHub Pages and
      committed a root `CNAME` (`feeltuner.com`); `git mv CNAME public/CNAME` so the
      build ships it; `base` stays `/` (`FEELTUNER_BASE` unset).
- [ ] GitHub Actions workflow `.github/workflows/pages.yml`: on push to `main` run
      `npm ci`, check, test, build and deploy `dist/` with the official Pages actions
      (`actions/upload-pages-artifact`, `actions/deploy-pages`, latest majors).
      Switch the Pages source to Actions:
      `gh api -X PUT repos/atiris/feeltuner/pages -f build_type=workflow` (or POST
      when Pages is not yet enabled); keep the custom domain and enforce HTTPS
      (`-F https_enforced=true` once the certificate exists).
- [ ] License: MIT for code (`LICENSE`), CC BY 4.0 for texts in `src/content/`
      (`src/content/LICENSE`); record the on-device model's license in the README;
      review outgoing content: no private notes, no temp/, no real personal data, no
      competitor material, no server internals.
- [ ] README: what it is with 3 screenshots from `.e2e/polish/final/`, live link
      feeltuner.com, features, privacy (all local; opt-in relay), languages and how to
      add one (copy `en.json`), run and check, feedback via GitHub issues, server note.
- [ ] Issue templates: bug, feature idea, translation.
- [ ] Scenario `.scenarios/first-week.md` with the `scenario-write` skill: a new
      adult installs the app on a phone, sets the left hand, tunes three feelings
      incl. a blend, quick-logs, marks a body sensation on the figure, reads
      what-now, logs for a child, shows guest mode, exports and imports, switches to
      Slovak.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`; push, confirm the Pages
workflow is green with `gh run list`, open https://feeltuner.com with the Playwright
MCP at 390x844 (no 404 on assets, service worker registered) and check it works
offline after the first load.
