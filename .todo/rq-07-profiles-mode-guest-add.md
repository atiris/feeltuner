# rq-07 - Profiles: my mode stays mine, guest mode warning, add a person like first run

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C17 C18 C19.
Owner (2026-12-18): "Môj režim (či som dospelák alebo dieťa) sa nesmie zmeniť zmenou v
profiloch." "Spustiť režim hosťa má pri kliku vysvetliť že tento režim je vhodný len keď ostatné
profily sú zamknuté, ináč sa hosť dostane aj do mojich denníkov a hneď ponúkne pridať pin do
môjho profilu v ktorom som teraz prihlásený. Ak je profilov viac a žiaden nemá pin tak vysvetlí
že viacero profilov nie je zamknutých ale aj po upozornení aj po ponuke na pridanie pinu umožní
zapnúť režim hosťa (ten sa ukončí normálnym prepnutím profilu)." "Pridať človeka - nemá naskočiť
hneď jeho profil ale má sa zobraziť pridávanie ako pri novej inštalácii - teda výber či ide o
dospelého alebo dieťa a zadanie jeho mena, potom sa objaví jeho plocha."

Spec: `privacy-sharing.md` (profiles, PIN, guest). Critical area: run the second-view review
subagent (AGENTS.md) on the guest/PIN change.

### Step 1 - All three [opus]
- [ ] Reproduce C17 first (change another profile's mode or add a child in the chooser, check
      the active profile's mode); fix the root cause (likely a shared/global mode flag or a
      patch applied to the active profile) so mode is a field of each profile only. Unit
      test in the profile state/domain test.
- [ ] Guest start (`ProfileChooser.svelte`): a sheet first. Text: guest mode is safe only
      when the other profiles are locked, otherwise a guest can open their diaries. If the
      current profile has no PIN: a button "Pridať PIN" (opens the existing PIN setup for it,
      then returns to the sheet). If other profiles lack a PIN too: name that several
      profiles are unlocked. "Spustiť režim hosťa" is always available after the text.
      Guest ends by the normal profile switch (check it does; no extra exit control).
- [ ] Add a person: reuses the first-run "who" step (adult/child choice + name with the check
      bead, unique name), then switches to that new profile's home. No jump to its profile
      page. Reuse the FirstRun components, no copy.
- [ ] Checks: `npm run check`, related vitest, `git diff --check`; review subagent on the
      guest/PIN diff, fix confirmed findings.

## Finish
Playwright MCP sk 390x844 then 1440x900: the three flows incl. guest with/without PINs. One
e2e for add-a-person and one for the guest warning, `npm test`, `npm run e2e`, commit.
`## Done` lists C17 C18 C19.
