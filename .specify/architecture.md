# Architecture

- Vite + TypeScript (strict) + Svelte 5 (runes), static output, hosted on GitHub Pages
  at the custom domain feeltuner.com (base `/`, `CNAME` deployed with the build),
  deployed by GitHub Actions on every push to `main`. Latest stable versions.
- PWA: `vite-plugin-pwa` (Workbox), installable, fully offline after the first load.
  Only the active language file loads at start (the other on a switch, both precached),
  and `index.html` paints a static shell before the JS runs, for weak phones.
- Rendering: raw WebGL2 with own small helpers (no three.js) in `src/gfx/`; Canvas2D
  fallback for the `static` tier.
- Storage: IndexedDB through `idb`; one database per device, stores `profiles`,
  `entries`, `events`, `settings`, `peers`, `snapshots`. Alpha: no migrations; a
  schema change bumps the version and recreates the stores (old local data is
  dropped) and an older backup format is rejected. Migrations return at release.
- Crypto: WebCrypto only. QR: a small generator library and `BarcodeDetector` with a
  JS decoder fallback.
- Markdown for help: a tiny renderer limited to headings, bold, italics, lists and
  links (no raw HTML).

## Source layout

```
src/
  app/        shell, router (hash based), stores, theme tokens
  gfx/        WebGL context, tiers, drop, liquid field, fluid swirl, static fallback
  domain/     pure TS: model types, question engine, blends, districts, stats
  content/    model.json, locales/en.json, locales/sk.json
  data/       IndexedDB repository, export/import, crypto
  sync/       SyncAdapter, LocalAdapter, QR codec
  storage/    own cloud storage providers (Google Drive, Dropbox, OneDrive), OAuth in the
              same window, opt-in backup target
  ai/         on-device model worker and adapter (opt-in)
  features/   composer, quick-log, journal, city, sandbox, what-now, help, profiles,
              partner, intimate, settings, onboarding
  ui/         shared Svelte components (liquid toggle, sheet, chips)
```

`domain/` has no DOM or Svelte imports and carries the unit tests. Features talk to
storage only through `data/`.

## Checks

- `npm run check` (svelte-check + tsc), `npm test` (Vitest), `npm run build`,
  `npm run e2e` (Playwright, Chromium, mobile 390x844 and desktop 1440x900 projects).
- UI work is verified with the Playwright MCP as a real user on a phone viewport;
  screenshots go to `.e2e/` and are judged by a subagent.

## Visual assets

Dynamic visuals are code. Static artwork (app icons, maskable icon, social preview,
kids onboarding illustrations) is produced by the owner with an image model from
the prompts in `assets/prompts.md`; until a file exists, code uses a generated
placeholder at the same path.
