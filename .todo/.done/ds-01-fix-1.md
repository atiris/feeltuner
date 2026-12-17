# DS 01 fix 1 - Menu items and the first-run language question

From the spec audit (`.research/spec-audit-20261217.md`) and the owner, 2026-12-17.
Spec: `.specify/home-and-records.md` (Menu, Home first run), `.specify/product.md` 1.

Depends on: ds-01-spec-audit.md

## Decisions
- Menu settings: one item "Nastavenia" / "Settings" opening `#/settings` (routeHref),
  shown for adults as now; the per-section items, the `setting()` helper and the
  `menu.settings.<section>` locale keys go when nothing else uses them (grep).
  `settingsHref(section)` stays for help and notices. Owner: "Nastavenia v menu len ako
  jedno tlačidlo, ak je to jedna stránka".
- Record group gains "Ohodnotiť deň" / "Rate the day" (adults, not guests) calling
  `openDayRecord` (`src/app/composer-state.svelte.ts:215`, today's key).
- Profile part gains "Zamknúť" / "Lock" when the active profile has a PIN; it calls
  `lockNow` (`src/app/lock-state.svelte.ts`) and closes the drawer. Kid short list
  keeps its items. Remove the stale comment "Rate the day ..., Lock ... join when those
  exist" in `src/app/MenuDrawer.svelte`.
- First run (`src/app/MistyIntro.svelte`): the language question
  (`firstrun.misty.language`) ends with "Zmeniť jazyk", which someone without Slovak
  cannot read. Put a universal language icon before the label (an own inline SVG in
  the spirit of the translate glyph: a Latin "A" and a CJK character on two
  overlapping cards, currentColor, aria-hidden; not Google's asset) and give the button
  a bilingual aria-label ("Zmeniť jazyk / Change language" in sk, plain in en). The
  speech panel gets wider: `min(26rem, calc(100vw - 2rem))` instead of 20rem (line
  ~238), text still wraps nicely at 390.
- Folded backlog (removed from BACKLOG.md by ds-01): `e2e/hardening.spec.ts:4` waits
  for a "Slovak" button in `look-settings` that no longer exists; rewrite it against
  `LanguagePicker.svelte`.
- e2e (one spec, `e2e/menu.spec.ts` or the existing menu spec): the menu has exactly
  one Settings item that opens `#/settings`; "Rate the day" opens the day record; with
  a PIN profile "Lock" shows the PIN pad.

### Step 1 - Menu and first run [sonnet]
- [x] Menu items, locales en + sk (native), stale comment.
- [x] First-run language icon and wider panel.
- [x] Hardening e2e fixed; menu e2e.
- [x] Playwright MCP 390x844 then 1440x900: menu, first run (clear storage), lock.

## Finish
`npm run check`, `npm test`, `npm run e2e` (affected specs), `git diff --check`;
commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17
Menu: one Settings item, Rate the day, Lock (PIN profiles); first-run language button with icon, bilingual label, wider panel; dock and menu e2e updated. Hardening e2e was already on LanguagePicker. Left out: nothing.
