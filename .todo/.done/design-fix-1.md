# Design fix 1 - Whole app vs the manual

Written by `ds-16-audit-whole-app.md` (2026-12-17) from its walk of every route at
390x844 and 1440x900. Spec: `.specify/design-rules.md` (Tokens: type, radii, page
column; Buttons, Chips, Toggle, Choice panel). The artifact section "Audit: Whole app
vs the manual" shows the findings and the rejected variants.

Depends on: ds-16-audit-whole-app.md

## Decisions
- Root cause of the type drift: `html, body` share `font-size: var(--fs-1)` (fluid,
  16.1-17.6 px). Keep `--fs-1` on `html` only (the rem base for spacing), set
  `body { font-size: var(--fs-body) }`, and give hint/meta text one global class
  `.meta` (13, `--text-dim`) in `theme.css` instead of per-page sizes.
- Page column: a token `--page-w: 48rem` in `theme.css`, used by `App` `main` and
  `PageHeader` `.row`; page-level column widths are removed, not retuned.
- Rejected: retuning every page's own max-width to 48rem (keeps eight literals that
  drift again); a scale-down of `--fs-1` (moves every rem spacing too).
- Native `<select>` in the journal filter sheet are left for ds-18 (its area).

### Step 1 - Type, radii, page column [sonnet]
Progress: hint/meta text uses the `--fs-meta` token (no global `.meta` class: it would be dead code). `Collection` `button.day` radius -> 999px (tall capsule). `BodyPage` desktop two-column grid dropped (600px figure does not fit the 48rem column): one column, figure 30rem centred. Left-edge check at 1440 was done by construction (row and main share `--page-w`); first-run veil blocked a live walk, so the Finish walk repeats it.
- [x] Type: `src/app/theme.css` - `html` keeps `font-size: var(--fs-1)`, `body` gets
  `var(--fs-body)`; add `.meta { font-size: var(--fs-meta); color: var(--text-dim) }`
  and `button, input, select, textarea { font: inherit }`. Replace per-page hint/meta
  sizes with the class or the token where they used `--fs-0`/inherit: `Me`, `Settings`
  and its `*Settings`, `Profiles`, `Help`, `ArticlesPage`, `Collection`, `Parking`,
  `QuestionGame`, `People` (`p.muted`, `.hint`, `.intro`, `dt/dd`, `label.field`),
  `JournalEntries` `span.meta`, `City` and park `p.note`. Off-scale literals to tokens:
  `HomeDrops` names -> `--fs-meta` (drop label 12-14 rule: 13), `Composer` names
  12.5 -> `--fs-label`, `MistySays` `p.say` 14.5 -> `--fs-body`, `p.tag` 12.1 ->
  `--fs-label`, `Design` `p.hint` -> `--fs-meta`, `Collection` `button.day` -> inherit.
- [x] Radii: `JournalEntries` `.row` 1.1rem, `Collection` `ul.shelf` 1.2rem,
  `ProfileList` `.who` 1.2rem -> `var(--r-card)`; `Collection` `button.day` 0.8rem ->
  `999px` (it is a pill-shaped day chip) or 50% if square - pick by its shape.
- [x] Page column: `--page-w: 48rem` in `theme.css`; `App.svelte` `main` max-width
  `calc(var(--page-w) + 2 * var(--space))`, the city/body 80rem rule removed;
  `PageHeader.svelte` `.row` `var(--page-w)`, the `.wide` rule removed. Drop the own
  column widths in `ArticlesPage` (44rem), `Help` (44rem), `QuestionGame` (44rem),
  `People` (40rem), `Design` (40rem, also its 32 px left padding at 390 -> the 16 of
  every page), `City` text (44rem). Wide pictures: `City` map and `BodyPage` figure
  break out of the column (`width: min(100vw - 2 * var(--space), 80rem)` centred with
  `margin-inline: calc(50% - ...)`), their tabs and text stay on it.
- [x] Check at 1440x900 that the back bead, title and first content line share one left
  edge on home, journal + city, body, people, articles, help, talk, `#/design`.

### Step 2 - Controls to the manual [sonnet]
- [x] Toggle: `src/app/LiquidToggle.svelte` -> 52x32 track, 24 px knob; off = clear
  glass (fill 0.09, border 0.34), white knob; on = `--glass-strong` track, `--glass-ink`
  knob, no calm tint; the knob still flows (`--dur-base`, reduced motion instant).
  Hit area 48 tall. Used on me and every `*Settings`.
- [x] Single-select chip groups: `Profiles.svelte` 132-133 adult/kid mode and 176 lock
  minutes -> `.chip` in `role="radiogroup"` with `role="radio"` + `aria-checked`
  (solid when picked). `ArticlesPage` tag filter `btn small` -> the same chip
  radiogroup (40 px). `JournalEntries` "Filtre" chip: remove whatever raises it to
  48 px (chip = 40). `QuestionGame` `.btn` min-height 2.75rem -> remove (button = 48).
- [x] i18n: add `articles.tag.{communication,conflict,partner,conversation,loneliness,friends}`
  to `src/content/locales/en.json` and `sk.json` (Slovak written natively); add a unit
  test that every tag in `src/content/articles/**` has a locale key in every locale.
- [x] Underlined text buttons -> secondary pills (`.btn`): `Me` `.welcome`;
  `Settings` "Dizajnový manuál" link (`a.btn` inside About); `Collection` lights
  heading link -> a plain `h3` and a secondary pill link under the section.
- [x] `HelpLink.svelte`: the 26 px ring -> the glass bead recipe at 32 px inside the
  44 px hit area (the search pill's clear-bead size), `?` icon in ink of the bead.
- [x] `Profiles.svelte` colour picks `.drop.pick` 1.6rem -> feeling drops 40 px with
  the picked white ring (Feeling drop), hit area 48.
- [x] `Me.svelte` selects (`compass-day`, `person-move`, `new-group`) -> `ChoicePanel`
  with a secondary pill trigger (value + chevron), `tap` confirm mode.
- [x] Strike the fixed lines in `design-rules.md` `## Inventory` (Type, Radii, Page
  columns, Toggle, `Me` `.welcome`, `HelpLink`).

## Finish
`npm run check`, `npm test`, `npm run e2e` (all: the page column and toggle touch every
route; extend `e2e/profiles.spec.ts` for the radiogroup mode pick and
`e2e/articles.spec.ts` for a translated tag chip), `git diff --check`; Playwright MCP
of me, settings, profiles, articles, collection, journal, city, body, talk, `#/design`
at 390x844 and 1440x900. Commit `fix(design): whole-app audit fixes`, push, move to
`.todo/.done/`.

## Done - 2026-12-17

Shipped both steps: type scale (body 15 px, meta tokens), radii to `--r-card`, one `--page-w` column (city map breaks out; body page is one column on desktop), toggle 52x32, radio chips, text buttons as pills, help bead, feeling-drop colour picks, `ChoicePanel` instead of the Me selects, tag labels with a locale test, inventory struck. Full check, unit tests (733) and e2e (148) pass; left edges and toggle size verified in the browser at 390 and 1440. Left out: native selects in the journal filter sheet (ds-18).
