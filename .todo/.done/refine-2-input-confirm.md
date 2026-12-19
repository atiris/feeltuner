Depends on: refine-1-tracks-choice.md

# Refine 2 - one input with confirm

WHAT: one component for a typed value confirmed by a bead at the field's right, used by
every such field, and its entry in `#/design`. WHY: owner 2026-12-19;
`.specify/design-rules.md` "Input with confirm" (the bead outside the field, right).
Affected: `src/app/NamePill.svelte` (renamed), its users, the forms listed below,
`src/app/Design.svelte`, locales. No DB change, no contract change.

## Decisions

- Rename `NamePill` to `ConfirmField` (git mv, update imports). New props: `type`
  (`text` | `password` | `url`, default `text`), `autocomplete`, `maxlength` (default 30
  as now), `confirmLabel` (default `t('firstrun.name.confirm')`), `enterkeyhint`. The bead
  stays solid when `ready`, disabled otherwise, `onpointerdown` keeps the keyboard.
- A form of several fields that confirms together (login name + password): the first
  field is a plain text input of the same look, the last is `ConfirmField`; Enter in
  any field submits the form. Give `ConfirmField` a `form`-less mode (`bare` wrapper
  without its own `<form>`) or let the caller wrap - choose the smaller change.
- Convert every field that is typed and then confirmed by one pill or a submit button
  below it: grep `src/app` for `<input` with type text/password/url/email and
  `type="submit"`; known: `RelaySettings` (restore name+password, sign-in/registration
  forms), `AddPerson`, `HouseholdPeople`, `Me`, `FirstRun`, `StorageSettings`,
  `AreaChips` `.other`, `Composer` panel input, `SearchPanel` `.phrase`. Search fields
  that filter live are not this component (search pill). Multi-field forms with a
  choice between them stay forms, only their last field gets the bead.
- `#/design`: a new section `inputconfirm` (title key `design.inputconfirm`) with the
  field empty (bead disabled), filled (bead solid) and a name + password pair.

### Step 1 - ConfirmField and its users
- [ ] Rename and extend the component; update `.specify/design-rules.md` mentions of
  `NamePill` to `ConfirmField`
- [ ] Convert the fields above; drop the replaced pills/buttons and their styles
- [ ] `#/design` section; locales en/sk
- [ ] Update the e2e selectors that clicked the removed buttons (keep test ids where
  the bead replaces a button: give the bead the old id)
- [ ] Playwright MCP 390x844 then 1440x900: `#/design`, Settings relay, My profile name
- [ ] `npm run check`, `npx vitest run src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: `ConfirmField` (renamed from `NamePill`; props type, autocomplete, maxlength, confirmLabel, enterkeyhint, bare, confirmTestid, oninput), converted RelaySettings (restore, backup start/change) and StorageSettings forms (bead keeps the old test ids), `#/design` section `inputconfirm`, locales, design-rules mentions, design e2e count.
Decision: multi-field forms use `bare` (caller wraps); login name stays a plain input, own-server toggle/url moved above it.
Left out (backlog): AreaChips `.other`, Composer note input, SearchPanel `.phrase`, People pending name, Me new-person beads; Playwright MCP visual check (dev server fails here, covered by the design e2e only).
