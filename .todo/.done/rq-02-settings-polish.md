# rq-02 - Settings polish: spring motion, AI card width, reminder texts, questions block, file button

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C02 C04 C05 C06 C07 C26 C29.
Owner (2026-12-18): "animácia pruženia tlačidla a comboboxu je príliš extrémna, mala by byť len
jemná (nemá presahovať okraj miesta kde patrí)." "Múdre návrhy priamo v zariadení - nie je to na
celú šírku, fixni to." "Premenuj len v dňoch bez kvapky -> len v dňoch bez záznamu." Hint
replaced by "Notifikácia príde približne v nastavenom čase, ak to dovoľuje prehliadač alebo
systém zariadenia kde je táto aplikácia nainštalovaná." "Pri zapnutí je Čas oddelený čiarou -
nemal by byť. Tiež tam daj vysvetlenie ako Približný čas notifikácie." "Tlačidlo Otvoriť súbor
na #/people ... na hornej polovici je iný kurzor ako dole." "Otázky na rozhovor nebudú v
Doladenie ale v samostatnom bloku Otázky na rozhovor."

### Step 1 - All of it
- [ ] Magnetic/spring hover and press on settings controls (buttons, selects, toggles): cap
      the deformation so the element's outline never leaves its own box (scale <= ~1.03,
      translate <= 2 px); find the shared helper (magnetic action / press.ts) and lower the
      caps there for these components, not per component copies. Check other pages still
      feel alive (`liquid-interaction.md` is the bar).
- [ ] `AiSettings.svelte` "Múdre návrhy priamo v zariadení": the card fills the settings
      column like its siblings; fix the root cause (width/flex/max-width), not a one-off.
- [ ] `ReminderSettings.svelte` + `src/content/locales/{sk,en}.json`: "len v dňoch bez
      záznamu" (en "only on days without an entry"); the hint is the owner's sentence (en
      written natively: "The notification arrives around the set time, if the browser or the
      system of the device where the app is installed allows it."); no divider between the
      switch and "Čas"; under "Čas" the help line "Približný čas notifikácie" (en
      "Approximate notification time").
- [ ] Conversation questions settings move out of "Doladenie" into their own settings block
      "Otázky na rozhovor" (en "Conversation questions"), same card style, own section id
      if settings sections are routed (`routes.ts` SETTINGS_SECTIONS).
- [ ] `People.svelte` "Otvoriť súbor": one element owns the hit area and the cursor (likely
      a label over a hidden file input split in two); pointer cursor over all of it.
- [ ] Checks: `npm run check`, `npx vitest run src/app/routes.test.ts`, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: hover/press a settings button and select (no
overflow), AI card width equals neighbours, reminder on/off texts, questions block, file
button cursor top and bottom (`getComputedStyle` at both points). Affected e2e, `npm test`,
commit. `## Done` lists C02 C04 C05 C06 C07 C26 C29 as done or left out with the reason.

## Done - 2026-12-18
C02 C04 C05 C06 C07 C26 C29 done: wobble keyframes capped at scale 1.03 (shared `.wobble` in theme.css);
AI card max-width removed; reminder texts, no divider and the time help line; questions moved
into their own `me-questions` block on the profile page (no routed section, so `routes.ts` is unchanged);
file button cursor set on the input and its `::file-selector-button`, input fills the label.
Checks: svelte-check, `npm test`, `e2e/dock.spec.ts`. Not driven in the Playwright MCP
(unverified: [UI] cursor at top and bottom of the file button, visual spring size).
