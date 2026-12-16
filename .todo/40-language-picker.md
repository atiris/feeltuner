# 40 - Language picker ready for many languages

Owner: many languages will come. "Automatically (by the browser)" stays the default;
a tap opens a panel to pick a language. Adding or switching a language must not slow
the app.

Parallel: yes
Touches: `src/app/i18n.svelte.ts` (+ test), `src/app/Settings.svelte` (or the settings
part that shows the language), a new `src/app/LanguagePicker.svelte`, `src/content/locales/`,
`src/content/locales.test.ts`, `vite.config.ts`, `src/sw.ts`, `.specify/emotion-model.md` (Languages).

### Step 1 - Registry, lazy loading, picker
- [ ] One registry is the only place a language is added: `src/content/locales/index.ts`
      lists `{ code, name }` (endonym: "Slovenčina", "English") and the loaders come
      from `import.meta.glob('./*.json')`, so a new language = a new JSON + one line.
      `Lang` becomes the registry's code type; `detectLang` matches full tag then base.
- [ ] Only the active catalog is loaded; English is the fallback for a missing key
      (loaded only when a key is missing). Switching keeps the old catalog until the
      new one has loaded (as today).
- [ ] Precache: locale JSONs are no longer all precached. Precache only the app shell;
      the service worker caches a locale on first fetch (cache-first, versioned with the
      build), so 30 languages do not cost every install 30 x 150 kB.
- [ ] Picker: the language row shows the current choice ("Automaticky (Slovenčina)");
      a tap opens a sheet: "Automaticky podľa prehliadača" first, then languages by
      endonym, the browser's languages on top, a filter field once there are more than
      8. Each row is 44 px.
- [ ] `locales.test.ts` checks every registered catalog has the same keys as `en.json`.
- [ ] Check: `npm run check`, `npm test`, Playwright MCP at 390x844 (switch sk/en/auto,
      offline reload keeps the chosen language).

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.
