# 01 Foundation

Read: `.specify/architecture.md`, `.specify/liquid-interaction.md` (Mobile first).

## Goal
A running, installable, bilingual empty shell with storage and test tooling, so every
later plan only adds features.

### Step 1 - Scaffold, shell, storage, i18n
- [x] Vite + Svelte 5 + strict TS at the repo root (latest stable), scripts `dev`
      (`--host 127.0.0.1`), `build`, `preview`, `check`, `test` (Vitest), `e2e`.
- [x] Layout per architecture.md; `src/app/` shell: full-viewport canvas layer + Svelte UI layer, hash router with
      empty routes `#/`, `#/tune`, `#/journal`, `#/city`, `#/sandbox`, `#/settings`,
      `#/help`.
- [x] Theme tokens (CSS custom properties): deep ink background with subtle grain,
      family hues from emotion-model.md as OKLCH tokens, type scale (one variable
      font, self-hosted, e.g. Inter or Manrope), safe-area insets, `100dvh` layout.
- [x] i18n: `src/content/locales/en.json` and `sk.json` with shell strings only;
      language from `navigator.languages`, fallback `en`, stored setting; typed key
      access; Vitest test for key parity between locales.
- [x] `src/data/db.ts`: IndexedDB through `idb`, stores from architecture.md, schema
      version 1 with an upgrade function; repository functions for settings; tests with
      `fake-indexeddb`.
- [x] PWA: `vite-plugin-pwa`, manifest (name FeelTuner, theme colors, standalone,
      portrait), generated placeholder icons (192, 512, maskable) at
      `public/icons/`, offline precache; `base` configurable for GitHub Pages.
- [x] Playwright config with `mobile` (390x844, touch) and `desktop` (1440x900)
      projects, one smoke spec (shell loads offline after first visit, language
      follows the browser).
- [x] `assets/prompts.md`: precise prompts for the owner's image model: app icon (a
      single luminous water drop with a soft spectral rim on deep ink, no text), maskable
      variant with safe zone, 1200x630 social preview, kids onboarding set (4 scenes of a
      friendly drop with eyes in a city of colored liquid districts, no heads or brains),
      with sizes, file names, paths and transparency needs.
- [x] README.md: one paragraph what FeelTuner is, run, check, license placeholder.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`; open the dev app with the
Playwright MCP at 390x844 and confirm the shell renders without console errors.

## Done - 2026-12-15
Shipped: Vite 8 + Svelte 5 + strict TS shell, hash router (7 empty routes), OKLCH theme
tokens with grain and Inter Variable (self-hosted via fontsource), en/sk locales with
parity test and browser-language detection, IndexedDB v1 (`idb`) with settings
repository and fake-indexeddb tests, PWA (offline precache, configurable
`FEELTUNER_BASE`), generated placeholder icons (`npm run icons`), Playwright mobile and
desktop projects with an offline and language smoke spec (runs against the built
preview), `assets/prompts.md`, README. Verified: check, test, build, e2e, dev app at
390x844 in the Playwright MCP without console errors.
Decisions: the language setting is stored (`language`: auto|en|sk) but has no UI until
plan 14; the canvas layer is an empty gradient placeholder until plan 02.
Left out: nothing.
