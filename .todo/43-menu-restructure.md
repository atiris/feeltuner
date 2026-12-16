# 43 - Menu apart from Misty: me, journal, sandbox

Owner: a tap on Misty will add an entry (plan 44), so the menu moves to a three-line
icon at the top on Misty's side and opens as a vertical cascade (the B layout). Fewer,
clearer items.

Depends on: 41-one-look.md
Touches: `src/app/Dock.svelte`, `src/app/dock-math.ts` (+ test), new `src/app/Me.svelte`,
`src/app/Journal.svelte`, `src/app/City.svelte`, `src/app/Settings.svelte`, `src/app/routes.ts`
(+ test), `src/app/App.svelte`, `src/content/locales/*.json`, `e2e/`, `.specify/product.md`,
`.specify/liquid-interaction.md`.

### Step 1 - New menu and the Me page
- [ ] Menu button: three lines, 44 px, top corner on Misty's side (follows handedness),
      opens the cascade downward. Misty's tap no longer opens the menu: until plan 44
      lands it opens the existing Tune.
- [ ] Items (3): **<profile name>** (person icon) -> `#/me`; **Denník** (journal icon) ->
      `#/journal`; **Pieskovisko** (sandbox icon) -> `#/sandbox`.
- [ ] `#/me` page: a header with the name; rows with icons: **O mne** (home icon:
      entries count, frequent feelings, current district), **Upraviť profil** (person
      icon: name, mode, PIN, profiles), **Doladenie** (tune icon: on/off switches for
      partner sharing, life area work, intimate diary, family mode, sound, reminders -
      each hides its UI when off; stored per profile), **Zbierka** (gem icon -> the
      collection), then **Nastavenia** (language, look, data, AI) and **Pomoc**.
- [ ] Journal gets tabs: Zápisy / Štatistiky / Mesto (city with its stats moves in);
      route `city` goes away, `#/journal/city` replaces it.
- [ ] Shortcuts: N new entry (Misty), J journal, M me; others removed.
- [ ] Specs: menu and routes described as above.
- [ ] Check: update affected e2e, `npm run check`, Playwright MCP at 390x844 and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
