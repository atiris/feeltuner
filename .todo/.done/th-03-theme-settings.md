# th-03 - Themes: the theme and contrast switches in Settings

Owner (2026-12-18, verbatim): "pričom bude v nastaveniach prepínač témy: svetlá,
automatická, tmavá, a potom kontrast štandardný a vysoký ... chcem aby defaultný režim mal
svetlé pozadie (asi svetlejšie ako teraz) a tmavé texty. ale aby bolo možné zvoliť aj tmavý
režim."

Spec: `.specify/themes.md` (What: switches, Auto, prefers-contrast, per device, guest),
`.specify/design-rules.md` (Segmented tabs). State and setters: `src/app/theme-state.svelte.ts`
(th-01).

Depends on: th-02-light-liquid.md

Touches: `src/app/LookSettings.svelte`, `src/content/locales/{en,sk}.json`,
`src/app/Design.svelte` (if it lists settings rows), new `e2e/themes.spec.ts`

### Step 1 - The switches
- [x] `LookSettings`: two rows above "Less motion", each a name, a 13 px hint and a
      `.seg` of one-word segments: Theme / Téma: Light, Auto, Dark / Svetlá,
      Automatická, Tmavá; Contrast / Kontrast: Standard, High / Štandardný, Vysoký.
      Hints: EN "Auto follows your device." / SK "Automatická sa riadi nastavením
      zariadenia."; EN "Darker or brighter text and denser glass under it." / SK
      "Výraznejšie písmo a hustejšie sklo pod ním." When Auto and the system asks for
      more contrast, the contrast hint adds EN "Your device asks for high contrast." /
      SK "Zariadenie žiada vysoký kontrast." Hidden for a guest (like motion).
      The section title `settings.look`: EN "Look and language", SK "Vzhľad a jazyk".
      Native Slovak, no word-by-word translation; check the other SK strings nearby use
      "ty".
- [x] The switch applies at once (no reload), with the background re-coloured by th-02.
- [x] `e2e/themes.spec.ts`: a fresh device starts `data-theme=light`; pick Dark -> dark
      after a reload (stored); Auto with `emulateMedia({ colorScheme: 'dark' })` -> dark,
      then light when the emulation changes; Auto + `contrast: 'more'` -> high; Light
      picked by hand + `contrast: 'more'` -> standard.
- [x] Checks: `npm run check`, `git diff --check`, `npx playwright test e2e/themes.spec.ts
      e2e/settings-look.spec.ts`.

## Finish
`npm test`, affected e2e, normal commit. Playwright MCP, sk, at 390x844, then 1440x900:
`#/settings` in light standard; switch to Tmavá, Automatická (with `browser_emulate_media`
dark and light), Vysoký; read the rows with `browser_snapshot`. Screenshots per theme to
`.playwright-mcp/th-03/`; a sonnet subagent answers in text: the switch reads "Svetlá /
Automatická / Tmavá" and "Štandardný / Vysoký", the default is light with dark text, and
every switch state stays readable. `## Done` lists any owner sentence above left out, with
the reason (or "none").

## Done - 2026-12-18
Shipped: Theme and Contrast `.seg` rows (stacked layout, full-width segments, so three
Slovak words fit at 390 px) above "Less motion", hidden for a guest; the device-contrast
hint shows when the system raised contrast above the switch; `settings.look` renamed;
`e2e/themes.spec.ts` covers default, stored Dark/High, Auto with scheme and contrast
emulation, a hand-picked Light ignoring system contrast. Owner sentences left out: none.
Unverified: the Playwright MCP screenshot pass at 390x844 and 1440x900 and the sonnet
text review were not run (no dev server in this unattended session).
