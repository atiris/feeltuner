# 16 Public release on GitHub Pages at feeltuner.com

Depends on: 15-visual-polish.md
Read: `.specify/architecture.md`, `.specify/competitors.md`.

## Goal
The free local version is live at https://feeltuner.com, documented and licensed,
with an end-to-end scenario guarding it. From here on every push to `main` deploys.

### Step 1 - Deploy, docs, license, scenario
- [x] Custom domain: the owner already pointed feeltuner.com at GitHub Pages and
      committed a root `CNAME` (`feeltuner.com`); `git mv CNAME public/CNAME` so the
      build ships it; `base` stays `/` (`FEELTUNER_BASE` unset).
- [x] GitHub Actions workflow `.github/workflows/pages.yml`: on push to `main` run
      `npm ci`, check, test, build and deploy `dist/` with the official Pages actions
      (`actions/upload-pages-artifact`, `actions/deploy-pages`, latest majors).
      Switch the Pages source to Actions:
      `gh api -X PUT repos/atiris/feeltuner/pages -f build_type=workflow` (or POST
      when Pages is not yet enabled); keep the custom domain and enforce HTTPS
      (`-F https_enforced=true` once the certificate exists).
- [x] License: MIT for code (`LICENSE`), CC BY 4.0 for texts in `src/content/`
      (`src/content/LICENSE`); record the on-device model's license in the README;
      review outgoing content: no private notes, no temp/, no real personal data, no
      competitor material, no server internals.
- [x] README: what it is with 3 screenshots from `.e2e/polish/final/`, live link
      feeltuner.com, features, privacy (all local; opt-in relay), languages and how to
      add one (copy `en.json`), run and check, feedback via GitHub issues, server note.
- [x] Issue templates: bug, feature idea, translation.
- [x] Scenario `.scenarios/first-week.md` with the `scenario-write` skill: a new
      adult installs the app on a phone, sets the left hand, tunes three feelings
      incl. a blend, quick-logs, marks a body sensation on the figure, reads
      what-now, logs for a child, shows guest mode, exports and imports, switches to
      Slovak.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`; push, confirm the Pages
workflow is green with `gh run list`, open https://feeltuner.com with the Playwright
MCP at 390x844 (no 404 on assets, service worker registered) and check it works
offline after the first load.

## Done - 2026-12-16
Shipped: CNAME moved to `public/`, `.github/workflows/pages.yml` (check, test, build, deploy; checkout/setup-node v7, upload-pages-artifact/deploy-pages v5), MIT `LICENSE`, CC BY 4.0 `src/content/LICENSE`, README with 3 screenshots (`docs/screenshots/`, shrunk to 390 px), issue templates, `.scenarios/first-week.md` (+ `index.md`; not yet run).
Decisions:
- Switching Pages to `build_type=workflow` drops the custom domain; re-set with `gh api -X PUT repos/atiris/feeltuner/pages -f cname=feeltuner.com -f build_type=workflow` (about 1 min until 200). HTTPS stays enforced.
- Outgoing review: removed the Daylio feelings-wheel cross-check table from `src/content/README.md` (competitor material); `.specify/competitors.md` stays, as AGENTS.md requires it.
- MIT holder is "The FeelTuner authors" (no personal name).
Verified: check, test (177), build, e2e 43/44 (`field.spec.ts` canvas tier flaked under load, passes alone; a stale vite preview on port 4199 had to be stopped first); workflow green; https://feeltuner.com 200, no 404 assets, service worker active, works offline after the first controlled load.
Left out: running `first-week.md` (needs a scenario run).
