# rq-08 - "Môj profil": one redesigned page

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C20 C21 C22 C24.
Owner (2026-12-18): "O mne a Upraviť profil zlúč na Môj profil. Neviem čo je používa sa v riadku
s menom - nemení sa to a je to zbytočné, potrebujem tam len check tlačidlo ako pri pridávaní
prvého nového účtu pri mene a bude to možné len ak už neexistuje profil s takým menom. Celá tá
sekcia Môj profil musí byť redizajnovaná." "Tlačidlo Zmeniť profil nemá čo robiť v Môj profil."

Depends on: rq-07-profiles-mode-guest-add.md
Spec: `design-rules.md`, `home-and-records.md` / `privacy-sharing.md` (profile). Files:
`Me.svelte`, `Profiles.svelte`, drawer entries in `MenuDrawer.svelte`.

### Step 1 - Merge and redesign [opus]
- [x] One route/page "Môj profil" (en "My profile") replaces "O mne" and "Upraviť profil";
      drawer and links point to it; the other route goes (routes.ts, tests).
- [x] Layout, top to bottom, one column at the settings width, cards in the one-glass style
      of `design-rules.md`: identity (colour bead - opens the colour choice; until rq-09 the
      current swatches in a sheet - name input with the first-run check bead, enabled only
      when the trimmed name differs and no other profile has it, case-insensitive),
      mode adult/child, PIN (set/change/remove, clear spacing from the name), desired state,
      relationship needs, feature switches (diary switch hidden in kid mode), data of this
      profile. Every section always open where it needs writing; no "používa sa" text.
- [x] No "Zmeniť profil" button on the page (switching lives in the drawer, rq-01).
- [x] Fix while here (backlog lines on this page): the swatch aria-labels read the family
      name, not `concept.threat.label`; remove those backlog lines.
- [x] Checks: `npm run check`, related vitest, `git diff --check`.

- Decisions: "O mne" and "Upraviť profil" were two folds of the one route `#/me`, not two
  routes; no route went, `#/me` is titled Môj profil / My profile (`nav.me`). The other
  people on the device (name, PIN, log for a child, remove) moved from the old
  `Profiles.svelte` list to a "Ľudia na tomto zariadení" card at the page end
  (`HouseholdPeople.svelte`, one row bead opens their sheet, design-rules Row actions);
  adding people stays only on the chooser (rq-07). Kept cards the plan list did not name:
  values/compass day and people & groups (open, they need writing); switches and question
  categories stay folds (no writing). Kid mode hides the adult feature switches; a child
  profile sees neither mode nor PIN (a parent sets it). Shared `NamePill.svelte` (first-run
  pill, now used by WhoStep, Môj profil and the person sheet), `pin-flows.ts`;
  `renameProfile` refuses a taken name. e2e: `addChild`/`switchTo` fixtures replace the
  removed "Add child" and "Switch profile" buttons.
- Left for Finish: a second-view review subagent (AGENTS.md, PIN flows moved to
  `pin-flows.ts` and the person sheet) besides the MCP check.

## Finish
Playwright MCP sk 390x844 then 1440x900, light + dark, adult and child: rename (unique /
duplicate disabled), mode, PIN. Screenshot pair to `.playwright-mcp/rq-08/`, a subagent
judges hierarchy and spacing in text. Affected e2e, `npm test`, `npm run e2e`, commit.
`## Done` lists C20 C21 C22 C24.

## Done - 2026-12-18
Shipped C20 C21 C22 C24: one "Môj profil" page, name check bead (unique, case-insensitive), no
"používa sa", no "Zmeniť profil" button, people on the device as a card at the page end.
Finish: second-view review (opus) found two issues, both fixed: `sex` joined `ADULT_FEATURES`
(a child could switch it on); the owner row in `HouseholdPeople` has no Remove. `e2e/pin.spec.ts`
now uses the `me-pin` card. MCP check at 390x844 and 1440x900 (Slovak, adult): rename bead
enables for a new name, no console errors; screenshots in `.playwright-mcp/rq-08/`. Not driven
by hand: dark theme, child profile, duplicate-name disabled state (covered by the e2e in
`profiles.spec.ts`). `relay.spec.ts:248` fails on main before this plan (already in BACKLOG).
