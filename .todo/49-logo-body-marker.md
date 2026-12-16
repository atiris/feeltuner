# 49 - New app logo and body-position marker

The owner's designs from `../ideas/` were never adopted (only a backlog line); the app
still shows the old icon and marker. Adopt both.

Touches: `public/` (icons), `vite.config.ts` or the manifest source, `index.html`,
`src/app/BodyMap.svelte`, `src/app/BodyFigure.svelte`, `src/app/body-figure.ts`.

### Step 1 - Icons and marker
- [ ] Logo: `../ideas/app-logo/feeltuner.svg` (final; `v01`-`v05` are discarded drafts,
      `build.cjs` shows how the PNG/ICO were made) becomes the favicon, the manifest icons
      (192, 512, maskable 512 with safe padding, apple-touch 180) and any in-app logo.
      Generate PNGs with a small node script in `scripts/` (sharp or resvg, whichever is
      already a dev dependency; otherwise add `@resvg/resvg-js` as a dev dependency).
- [ ] Body marker: re-implement the look of `../ideas/body-marker/index.html` (final
      version, not `v01`-`v04`) in `BodyMap.svelte` / `BodyFigure.svelte`: the marker that
      shows where a feeling sits and its sensation. Keep behaviour, ids and stored data;
      only the look changes. Read the idea's code, do not copy it verbatim if it does
      not fit Svelte; no new runtime dependency.
- [ ] Remove the backlog line "Adopt codex's new app icon ..." from `.todo/BACKLOG.md`.
- [ ] Check: `npm run check`, the body e2e spec if one exists, Playwright MCP at
      390x844: favicon/manifest served, body map marks a region and the new marker shows.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.
