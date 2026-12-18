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

## Done - 2026-12-18
C30 C31. A person now holds `groups: string[]` (none = ungrouped; DB version 19, no migration,
backup round trip tested). Me, "People and groups": a row of group chips (own groups have a
x bead, with a confirm when they hold people; the people stay), a trailing "+" for a new own
group; under it, per group with people (or the tapped chip) the person chips: x leaves the
group, "+" opens the shared choice panel of other people with a "New person" action. People
without a group sit under "No group", where x deletes the person. "What I need from my
people": above the texts the current "What helps me now" chips (read-only, the only lasting
relationship-needs setting there is) with a Change link to the People page.
Decisions: built-in groups cannot be removed (records name them by id), so only own groups
carry the x; renaming a person or an own group is dropped from the chip editor (not asked
for); `talk.spec.ts` adapted to the new adder.
Checks: `npm run check`, `npm test` (802), `npm run e2e` 171 of 176 (known relay backup and
offline smoke, both in BACKLOG; talk spec fixed). Unverified: [UI] the Playwright MCP browser
could not load the app (the dev server on 5199 served HTML for the JSON fetches); the e2e
drove the chip editor at 390 and 1440 instead.
