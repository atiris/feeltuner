# rq-05 - Misty's menu as beads instead of the pill column

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C39.
Owner (2026-12-18): "Keď kliknem na Misty nechcem to divné menu čo vidím teraz ktoré sa zobrazuje
aj s horizontálnymi a vertikál posuvníkmi sem tam.. chcem aby všetko fungovalo na guličkových
ponukách teda guličky s pocitmi sa odsunú hore (ak je dosť miesta) alebo úplne zmiznú a vysunú
sa nové guličky s ponukou Pocity, Telesný prejav, Ľudia, Môj deň, Zápis do denníka, Partner,
Intímne a podobne... podľa toho čo je povolené."

Depends on: rq-04-emotion-motion-add.md

Spec: `home-and-records.md` (Misty's quick menu), `liquid-interaction.md`. Replaces fd-05's
pill column (`.todo/.done/fd-05-misty-quick-menu.md`); the kind list stays `menuKinds(...)`
in `src/domain/composer.ts` (order, audiences, sandbox, guest).

### Step 1 - Bead menu [opus]
- [ ] `MistyMenu.svelte` becomes a bead menu: one round glass bead per kind (the home
      feeling-bead look and size, icon + short label under it), laid out in the home drop
      area in the same arrangement logic home uses for feelings (rows centred, no scroll
      container, never a scrollbar). Labels: Pocity, Telesný prejav, Ľudia, Môj deň, Zápis do
      denníka, Partner, Intímne (EN native), only the kinds `menuKinds` gives.
- [ ] Opening: if the viewport has room for both, the feeling beads move up and shrink
      (~0.7) and the menu beads bud out of Misty under them; otherwise the feeling beads
      fade out and the menu beads take their place. Staggered ~40 ms, reduced motion =
      opacity. Closing (Misty again, Escape, tap outside, back) reverses and restores focus.
- [ ] Keep: a marked feeling makes a Misty tap pour, not open the menu; keyboard arrows move
      between beads. Remove the pill column code and its CSS.
- [ ] Checks: `npm run check`, `npx vitest run src/domain/composer.test.ts`, `git diff --check`.

## Finish
Playwright MCP sk 390x844, 360x640 (short) and 1440x900, light + dark: open, every bead
opens its record, back returns home, no element with a scrollbar (`scrollWidth >
clientWidth` / height check on the menu and its ancestors), child sees only its kinds.
`e2e/dock.spec.ts`, `e2e/new-route.spec.ts`, `npm test`, `npm run e2e`, commit.
`## Done` lists C39.
