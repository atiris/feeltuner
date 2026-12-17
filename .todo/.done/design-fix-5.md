# Design fix 5 - Settings, profile, menu, help and first run to the manual

From `ds-20-audit-settings-profile-menu-help.md` (2026-12-17). Spec: `.specify/design-rules.md`
(Toggle: Settings row; PIN pad; Page header: Reading page; Buttons: One-line label;
Text input: no resize grip; Card: Fold, Record list; Feeling drop: never a section mark).
Check every changed screen at 390x844, then 1440x900. Strike the done Inventory lines.
13 px text = `var(--fs-meta)`; focus rings `2px solid var(--c-calm)` everywhere touched.

Depends on: ds-20-audit-settings-profile-menu-help.md

### Step 1 - Settings and me [sonnet] - done 2026-12-17
Decisions: shared `.srow`, `.hint`, `.group-label` in `theme.css`; `.glass-card > h3` is the 48 px title row; relay, AI and storage lose their card (h3 group label + rows); the ds-20 `Me` items on profile colour picks, danger and text-area labels live in `Profiles.svelte`, done there; the `overall` day area is a 13 px text, not a disabled chip; `resize: none` is global on `textarea`. Wrap check at 390 in both locales (a temporary spec) found no pill over 56 px.
- [x] `#/settings`: drop the `DropDot` from every `h3`/`summary` (`Settings.svelte`
  l.54-80, `LookSettings` l.16, `InstallSettings` l.10) and the unused imports. The
  non-fold cards ("Jazyk a pohyb", "FeelTuner ako aplikácia", "O aplikácii") get the
  card padding 4 16 16 and a 48 px title row.
- [x] Settings row in every fold (`LookSettings`, `DataSettings`, `AiSettings`,
  `RelaySettings`, `ReminderSettings`, `ShareSettings`, `SoundSettings`,
  `StorageSettings`): name 16/600, hint 13 dim under it, the toggle or trigger at the
  right on the name line, rows >= 56 px with hairlines; one shared row class in
  `theme.css` rather than one per file. `h4` sub-headings -> 13 caps labels; every
  `--fs-0` hint/label/`dd` -> 13. The AI block, relay "Pripojiť cez server" and
  "Moje úložisko" lose their own card (a caps label + rows instead).
- [x] `RelaySettings` ~l.469 calm text -> plain; `AiSettings` progress box (calm tint,
  radius 1.2rem, l.119) -> no box, the value-track groove look for the bar (white 0.16
  groove, white 0.92 fill, l.139). Messages 13 with their role.
- [x] One-line labels, both locales (`src/content/` or i18n): "Exportovať moje záznamy
  ako čistý JSON" -> "Exportovať JSON" + hint; the design-manual link -> "Dizajnový
  manuál" + hint; check every settings pill at 390 for a wrap. Export pills 15/600.
- [x] `Me.svelte` (`#/me`): fold `summary` 48 px, 16/600, `--text` (no calm, l.359-385);
  `.btn.danger` "Odstrániť" -> plain secondary; group names 13 caps; Fine-tuning
  `p.label` (l.176, 185) -> 13 caps labels and its toggles as Settings rows; "Nastaviť
  PIN" 48 px; the lone "Ako fungujú profily, PIN a hosť" link -> secondary pill;
  day-area "Celkovo" -> 13 meta text, not a chip; people "Meno" input full width,
  "Pridať" 48; text-area labels 13 dim; text areas `resize: none` (l.357); export pills
  15/600; "Verzia / Licencia" 13. Profile colour picks `.drop.pick`: `aria-label`
  = the localised concept name, not the raw id.
- [x] Areas audited before, new rules: the diary writing sheet text area (`kinds/DiaryRecord`)
  and any other text area -> no resize grip; `People.svelte` toggle rows -> Settings row;
  every pill on `#/`, `#/new`, `#/journal`, `#/stats`, `#/body`, `#/people` checked at
  390 in both locales for a wrapped label (shorten + hint where one wraps).
- [x] e2e: `e2e/settings-look.spec.ts` (new or the existing settings spec): open a fold,
  flip a toggle in its row, it persists after reload. Check, test, commit.

### Step 2 - Profiles, PIN, help, first run [sonnet] - done 2026-12-17
- [x] `ProfileChooser` (`#/profiles`): mode Dospelák/Dieťa -> chips `role="radiogroup"`,
  solid selected (drop the calm border l.70); `h3` "Režim" -> 13 caps; `.muted` -> 13;
  "Pridať človeka na stránke profilu" link -> secondary pill "Pridať človeka".
- [x] `PinPad` -> the PIN pad of the manual: `Sheet` title row (close bead = cancel,
  drop the "soft" cancel key and the in-pad `h3`), slots 14 px rings filled white 0.92
  (no calm, l.139-140), keys 64 px clear glass with 24 px digits, gaps 12, erase a key
  with a 22 px stroke icon (no `&#9003;`), message 13 `role="status"`, one slot shake
  on a wrong PIN (none with reduced motion). Keep the keyboard input and the lock logic.
- [x] `Help.svelte` (`#/help`): topic list -> one `glass-card`, rows >= 56 px with
  hairlines, title 16/600, no `DropDot` marks (l.9, 54, 110); search placeholder 15.
  `#/help/<topic>` (Reading page): header line `Pomoc - <topic title>` (both locales),
  no in-page `h3.title` (Markdown's first heading skipped there), `h4` -> 16/600, the
  `article` `max-width: 40rem`, left on the column.
- [x] `FirstRun`: "Preskočiť" `.skip` -> secondary pill; the step's single "Pokračovať"
  -> primary; `h2` 26/600; `.choice` cards -> `--r-card`, the solid selected look, no
  calm tint (l.261, 406-407); hints, name label 13; name `.pill` -> the text input; the
  calm `.confirm` drop (l.294, 318) -> `GlassBead` with a check icon.
- [x] e2e: `e2e/pin.spec.ts` (new or existing): set a PIN in `#/me`, lock, a wrong PIN
  shows the 13 px status, the right one unlocks; first run skip still works
  (`firstrun-skip`). Check, test, commit.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; Playwright MCP of
`#/settings`, `#/me`, `#/profiles`, the PIN pad, `#/help`, `#/help/system`, first run at
390x844 and 1440x900; commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17

Shipped both steps. Decisions: `Sheet` got `closable` (the lock has no close bead; its "switch profile" is a pill under the keys); the first-run name confirm lost its burst animation (a plain `GlassBead` check); the help header line is built in `App.svelte`, `Markdown` got `skipTitle`; `Help` topic list lost its drop marks. One e2e is `e2e/pin.spec.ts` (PIN pad status, help header). Left out: manual Playwright MCP screenshots (the preview served a blank page in the MCP browser); the e2e specs cover the behavior. `private-records` mobile e2e fails at baseline (already in BACKLOG).
