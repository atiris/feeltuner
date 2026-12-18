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
- [ ] One route/page "Môj profil" (en "My profile") replaces "O mne" and "Upraviť profil";
      drawer and links point to it; the other route goes (routes.ts, tests).
- [ ] Layout, top to bottom, one column at the settings width, cards in the one-glass style
      of `design-rules.md`: identity (colour bead - opens the colour choice; until rq-09 the
      current swatches in a sheet - name input with the first-run check bead, enabled only
      when the trimmed name differs and no other profile has it, case-insensitive),
      mode adult/child, PIN (set/change/remove, clear spacing from the name), desired state,
      relationship needs, feature switches (diary switch hidden in kid mode), data of this
      profile. Every section always open where it needs writing; no "používa sa" text.
- [ ] No "Zmeniť profil" button on the page (switching lives in the drawer, rq-01).
- [ ] Fix while here (backlog lines on this page): the swatch aria-labels read the family
      name, not `concept.threat.label`; remove those backlog lines.
- [ ] Checks: `npm run check`, related vitest, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900, light + dark, adult and child: rename (unique /
duplicate disabled), mode, PIN. Screenshot pair to `.playwright-mcp/rq-08/`, a subagent
judges hierarchy and spacing in text. Affected e2e, `npm test`, `npm run e2e`, commit.
`## Done` lists C20 C21 C22 C24.
