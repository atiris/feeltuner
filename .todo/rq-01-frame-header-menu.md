# rq-01 - Header menu button, footer games, menu drawer pour, header/footer colour

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C01 C03 C08 C09 C16 C25 C38 C40.
Owner (2026-12-18): "Tlačidlo menu sa postaví hore vpravo ... logo a back bude vždy vľavo a menu
tlačidlo vždy vpravo, ak je šírka príliš široká tak na okrajoch strednej časti vhodnej šírky, ak
je úzke, tak názov na dva riadky vhodne zalomený a jemne menší." "Namiesto tlačidla menu vo
footri tam budú hry." "Misty ani dolný riadok nebude pri otvorenom menu." "otvorenie menu nemá
peknú animáciu, nechaj to otvoriť ako rozliatie." "hlavičku aj footer daj rovnakou farbou, jemne
svetlejšou ako pozadie (dneska je viac svetlejšie ako by som chcel), a jemne tmavšou pri tmavej
téme (dneska je príliš tmavá, najmä hore)." "Zmeniť profil bude ako tlačidlo v menu so šípkami
vľavo vpravo (alebo nájdi vhodnejšie) hneď vľavo vedľa X." "V menu aj kliknutie na farebnú
guličku otvorí profil a klávesové skratky ako M a N z menu zruš (v aplikácii môžu zostať)."
"Telesné prejavy z hlavného menu preč."

Spec: `.specify/home-and-records.md` (frame, dock, menu), `liquid-interaction.md`,
`design-rules.md`, `themes.md`. Record the changes there (WHAT/WHY).

### Step 1 - Frame, drawer, colours
- [ ] `PageHeader.svelte`: back bead or logo left, menu bead right, one row. Both beads sit at
      the edges of the same centred content column the pages use (max width from the frame),
      not the viewport edges. Under ~420 px the title may wrap to two lines, balanced
      (`text-wrap: balance`), one step smaller; never ellipsis.
- [ ] `Dock.svelte`: the menu bead leaves the footer; its slot becomes Games (opens the
      existing `QuestionGame` route/sheet; a simple game-ish icon in the bead style). Kids get
      the bead only if the game is offered to kids today; otherwise the slot stays empty.
- [ ] Open drawer: Misty and the whole bottom row are hidden (fade/slide out with the
      drawer's motion, back on close); focus/Escape behaviour unchanged.
- [ ] Drawer opening = a pour: the panel spreads from the menu bead (top right) like liquid
      (clip-path circle/blob from the bead's centre, ~350 ms, slight overshoot of the edge
      blur only); closing reverses. Reduced motion / still tier: fade only.
- [ ] Drawer head: a change-profile bead with left-right arrows (two opposed arrows icon)
      immediately left of the X, opens the profile chooser; the old text entry for it goes.
      The colour bead of the profile opens Môj profil like the name does. No shortcut
      letters (M, N, J...) shown in the drawer; the keys keep working in the app.
      "Telesné prejavy" entry removed from the drawer.
- [ ] Theme tokens: one `--bar` surface for header and footer. Light: page background
      lightened by about half of today's difference; dark: background darkened by about half
      of today's header difference (header and footer equal). High contrast keeps its own.
- [ ] Checks: `npm run check`, related vitest (dock-math, routes), `git diff --check`.

## Finish
Playwright MCP, sk, 390x844 then 1440x900, light and dark: header row on home, settings and
a long title page; drawer pour open/close; Misty and footer hidden while open; profile bead
and colour bead targets; games bead opens the game. Update the e2e that used the footer menu
bead. `npm test`, `npm run e2e`, commit. `## Done` lists C01 C03 C08 C09 C16 C25 C38 C40 as
done or left out with the reason.
