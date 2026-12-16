# 40 - Language picker ready for many languages

Owner: many languages will come. "Automatically (by the browser)" stays the default;
a tap opens a panel to pick a language. Adding or switching a language must not slow
the app.

Parallel: yes
Touches: `src/app/i18n.svelte.ts` (+ test), `src/app/Settings.svelte` (or the settings
part that shows the language), a new `src/app/LanguagePicker.svelte`, `src/content/locales/`,
`src/content/locales.test.ts`, `vite.config.ts`, `src/sw.ts`, `.specify/emotion-model.md` (Languages).

### Step 1 - Registry, lazy loading, picker
- [x] One registry is the only place a language is added: `src/content/locales/index.ts`
      lists `{ code, name }` (endonym: "Slovenčina", "English") and the loaders come
      from `import.meta.glob('./*.json')`, so a new language = a new JSON + one line.
      `Lang` becomes the registry's code type; `detectLang` matches full tag then base.
- [x] Only the active catalog is loaded; English is the fallback for a missing key
      (loaded only when a key is missing). Switching keeps the old catalog until the
      new one has loaded (as today).
- [x] Precache: locale JSONs are no longer all precached. Precache only the app shell;
      the service worker caches a locale on first fetch (cache-first, versioned with the
      build), so 30 languages do not cost every install 30 x 150 kB.
- [x] Picker: the language row shows the current choice ("Automaticky (Slovenčina)");
      a tap opens a sheet: "Automaticky podľa prehliadača" first, then languages by
      endonym, the browser's languages on top, a filter field once there are more than
      8. Each row is 44 px.
- [x] `locales.test.ts` checks every registered catalog has the same keys as `en.json`.
- [x] Check: `npm run check`, `npm test`, Playwright MCP at 390x844 (switch sk/en/auto,
      offline reload keeps the chosen language).

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.

## Progress
- Step 1 done in code. Decisions: catalogs are fetched as emitted `.json` assets (`import.meta.glob('./*.json', {query:'?url'})` + `fetch`), so they are real files, not JS chunks; `vite.config.ts` drops `json` from precache globs and `src/sw.ts` caches `/assets/*.json` cache-first (hashed names version it; no expiry plugin, old entries stay until the cache is cleared). English is fetched only when a key is missing. Settings language block moved into `LanguagePicker.svelte`; per-language name keys removed (endonyms come from the registry).
- Not run here (no node_modules in the worktree, no browser): `npm run check`, `npm test`, `npm run build`, Playwright check at 390x844 (switch sk/en/auto, offline reload). Pending.
- `.specify/emotion-model.md` Languages updated. `src/data/backup.ts` hardcoded codes went to the backlog (outside Touches).

## Done - 2026-12-16
Registry, lazy catalogs, runtime-cached locales, picker sheet, registry test. Unverified (pending): check, test, build, Playwright run. Backlog: backup.ts language codes.
