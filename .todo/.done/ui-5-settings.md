# UI 5 - Settings: fewer choices, readable, one look

Owner request 2026-12-17. Why: render quality and tilt are machine matters, not
preferences; kid mode belongs to the profile; the section titles are barely readable
("Vzhľad a ovládanie" has very low contrast); the help search field is hard to read.

Depends on: ui-1-page-frame.md

## Decisions
- Liquid quality is always automatic: remove the tier chips (`LookSettings.svelte`) and
  the stored tier choice (`chooseTier` persistence in `stage.svelte.ts`); the auto tier
  logic stays. "Menej pohybov" (renamed from "Pokojný pohyb", en "Less motion") is the only
  motion switch and still selects the still tier. The Lab page may keep a non-stored
  override if it has one.
- Tilt is always on where the browser gives orientation without asking (Android); where
  it needs a permission (iOS) it stays off, no switch; desktop keeps the pointer sheen.
  Remove the tilt switch and its stored choice (`tilt.svelte.ts`, `chooseTilt`).
- Kid mode switch leaves Settings (it moves to the profile page in ui-6).
- One section "Jazyk a pohyb" (en "Language and motion"): language picker, "Menej
  pohybov", "Jemný tón" (the sound switch from `SoundSettings`, renamed in its label).
  The sound fold keeps the rest (reminders, AI).
- Readability: every section title and fold summary uses `--text` at full contrast and
  the same size and weight; check WCAG AA (4.5:1) on the glass card with axe. One look for
  all sections (fold cards, same padding, open state visible - a rotated chevron).
- Help search field (`Help.svelte` `.search input`): the global field rule
  (as the composer's search pill), readable text and placeholder (AA).
- Alpha: stored tier/tilt keys simply ignored; no migration.
- Specs: `.specify/liquid-interaction.md` (tiers automatic, tilt automatic),
  `.specify/home-and-records.md` (Tilt paragraph).

### Step 1 - Settings and help field
- [ ] Open (tier and tilt choices removed, motion renamed: done): merge the language/motion/tone section (sound switch "Jemný tón" into LookSettings, title "Jazyk a pohyb").
- [x] Kid mode switch removed from Settings (ui-6 adds it to the profile; until then the menu and first run still set it).
- [ ] Contrast and one fold look; help search field.
- [ ] Specs.
- [ ] Playwright MCP 390x844 then 1440x900 on `#/settings` and `#/help`; axe has no
      contrast violations on both.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/hardening.spec.ts` (language switch,
updated), `git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: language, "Less motion" and the "Gentle tone" switch in one section "Language and motion" (SoundSettings now inside LookSettings, the sound fold keeps reminder and AI and is hidden for child profiles); global `h3` section titles now `--text`, fold-summary size and weight; Help search field uses the global pill rule (only the placeholder colour kept); specs updated. Verified with `npm run check`, `npm test`, axe (hardening spec, settings and help, mobile and desktop). Decision: the contrast rule is the global `h3` in `theme.css`, so every page title matches. Left out: the interactive Playwright MCP pass (axe e2e covers contrast on both viewports).
