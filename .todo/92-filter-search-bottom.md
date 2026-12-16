# 92 - Filter and search live at the bottom and act on the drops above

Owner (2026-12-16): a tap on the filter does too much (the composer opens, a panel covers
the top); the filter should sit at the bottom and filter what is above so the feelings stay
visible; the same for the search. Canvas artboards Filter and Hľadanie:
https://claude.ai/artifact/7wukuNqyAZSsz6TUBDkPgQ#artboard-Filter

Depends on: 91-home-quick-log.md
Parallel: yes
Touches: `.specify/home-and-records.md`, `src/app/SearchPanel.svelte`, `src/app/Dock.svelte`, `src/app/composer-state.svelte.ts`, `src/app/Home.svelte`, `e2e/filter-search.spec.ts`, `e2e/composer-search.spec.ts`
Touch notes: `.specify/home-and-records.md`, `src/app/SearchPanel.svelte`, `src/app/Dock.svelte`, `src/app/composer-state.svelte.ts`, `src/app/Home.svelte`, locales sk/en, `e2e/`.

### Step 1 - Filter
- [ ] The filter bead toggles a floating sheet (design-rules sheet) docked right above the
      bead row; the bead shows pressed while open. Misty stays home, the composer does not
      open, nothing covers the top.
- [ ] Above it, home shows the feeling families (12 drops, 4 columns); chips (pleasant,
      unpleasant, calm, tense, with others, past, future, ...) combine with AND; drops
      that do not match fade to 0.28 and shrink to 0.82, live, 300 ms. A count line on top
      ("5 z 12 pocitov sedí"). "Zrušiť" clears. A tapped matching drop opens the composer
      with it marked. Close: the bead again, Escape, tap outside.
### Step 2 - Search
- [ ] The search bead opens a glass pill field docked in the same place (keyboard-safe:
      it rides above the on-screen keyboard via visualViewport); results appear above as
      drops with the family name under the label; a tapped drop opens the composer with
      it marked. The composer's own search bead uses the same field.
- [ ] Remove the old top panel paths of SearchPanel that become dead.
- [ ] e2e: filter "Príjemné" fades sadness and keeps joy; search "nervózny" shows a fear drop.

## Done
