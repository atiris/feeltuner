# rq-11 - People and groups as chips; my relationship needs on "Čo potrebujem"

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C30 C31.
Owner (2026-12-18): "Ľudia a skupiny treba redizajnovať - má tam byť systém pridávania /
odoberania skupín a ľudí do skupín - možno len zobrazovať chipy skupín a potom chipy ľudí v
skupinách ktoré majú ľudí a x ich vyradzovať a chip + ich pridávať." "Sekcia Čo potrebujem od
svojich ľudí by asi mala zobraziť aj moje nastavenie vzťahových potrieb (to sa tak rýchlo
nemení) okrem tých textov čo tam sú."

Spec: `home-and-records.md` / `wellbeing.md` (people hierarchy, needs). Files:
`People.svelte`, `people-list.svelte.ts`, `ChipGroup.svelte`, `NeedChips.svelte`.

### Step 1 - Chips editor and needs
- [ ] Groups row: one chip per group (family, work, ... and own ones) with an x (remove;
      confirm when it has people - the people stay, ungrouped) and a trailing "+" chip
      (new group: inline name input with the check bead). Under it, for each group that has
      people, the group name and its people as chips: x removes the person from that group
      (not from the app), "+" opens the shared choice panel (`ChoicePanel.svelte`) with
      search to add existing people or type a new name. A person may be in several groups.
- [ ] Data model: if people hold one group, make it a list (alpha: no migration, bump DB
      version); backup round trip.
- [ ] "Čo potrebujem od svojich ľudí": above the existing texts, my current relationship
      needs (the profile setting, read-only chips) with a link to edit them in Môj profil.
- [ ] Checks: `npm run check`, related vitest (data round trip), `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: add/remove group, add/remove person in two groups,
needs visible. One e2e for the chip editor, `npm test`, `npm run e2e`, commit.
`## Done` lists C30 C31.
