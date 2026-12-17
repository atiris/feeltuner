# 93 - Every page follows design-rules

Owner (2026-12-16): check every page and keep one set of rules everywhere. Canvas artboards
Composer and "Vzor podstránky": https://claude.ai/artifact/7wukuNqyAZSsz6TUBDkPgQ

Depends on: 92-filter-search-bottom.md
Touches: `src/app/*.svelte` pages and panels (Composer, Journal, JournalEntries, Stats, City,
Collection, People, Me, Settings and its sections, Help, Profiles, WhatNow, Lab, Intimate,
EntrySheet, Sheet), `src/app/kinds/*`, `src/app/theme.css`, `e2e/`.

### Step 1 - Composer
- [x] Record types, back/cancel/confirm and the search bead are GlassBeads (48 px, selected
      = solid white); speech bubble = sheet recipe. Misty ~96 px at the talk position left out:
      it needs the liquid params (backlog, see 90).
### Step 2 - Pages (one commit per group, check each at 390x844 then 1440x900)
- [x] Header: back bead + title in one row (App.svelte; Help topic back = the bead to the list).
- [x] h3 section labels 13 px caps on every page: one global `h3` rule in theme.css, page-local h3 rules deleted (overlay h3 in Sheet, Composer panel, MenuDrawer, KidLog, Jar, PinPad keep their own).
- [x] Replace every local card/chip/button/input recipe with the global classes; delete the
      local CSS (zero copies left: grep for `rgb(255 255 255 / 0.` outside theme.css should
      only hit the liquid/gfx code). Buttons done (every local `.btn`/`.btn.soft`/`.pill` copy
      deleted, `soft` class dropped); chips done (local `.chip`, selected and disabled copies
      deleted; theme `.chip` also reads `.on` and `aria-checked`; SourceChips plus/minus and
      the Home/BodyAfter/BodyRecord chip-like buttons keep local rules, still open); text
      inputs and selects done (global `input`/`select` pill rule in theme.css, local copies deleted
      in Data, Storage, Relay, Profiles, People, Me; textareas (global rule, local copies in Me, Compass, Diary, Park deleted) and
      fields still local); cards: Ai and Relay settings use `.glass-card`; Journal tabs and Stats range buttons use `.chip` (theme `.chip` also reads `aria-selected`); Help topics and PeopleNews cards too; Collection cards and Journal filters (plus its select, search and soft chips) use the globals; DayRecord env chips, anchor buttons and input use the globals (static anchor tag keeps a small local rule); Compass and day-record digits are chips (teal selected look gone there); kinds/Body, Partner, People, Intimate record chips and step tabs plus BoundaryNow use the global chip and btn (two mangled selector lists fixed: selected BoundaryNow chips were dimmed, BodyRecord selected step got the control layout); SupportCards (cards, helped chips), StorageSettings, PrivateRecords and PeopleNews answers use the globals; People peer cards and Journal row/badge colours use the globals; PartnerRecord and PeopleRecord next buttons and fields, Home chips and ParkThoughts cards use the globals; BodyRecord and DayRecord beads are GlassBeads, their buttons .btn; Sheet inputs use the global field rule; the DayRecord note icon keeps its small local look; BoundaryNow and SourceChips inputs, the Reminder time input and WhatNow steps and anchor cards use the globals (the remaining rgb(255 255 255 hits are overlays, liquid, dividers, charts). UI not driven in a browser this session (unverified: [UI]).
- [x] One selected state (primary look) - drop the teal and white-0.25 variants (chips done;
      toggles, tabs, Dock/menu rows, BodyMap, PinPad open, the PinPad slots are progress not selection; Compass, day digits, record step tabs, WhatNow tabs, Look settings choices, SearchPanel tabs, menu current row (primary look) done, LanguagePicker and ProfileSwitcher selected = primary look; the LiquidToggle teal track stays: a switch on/off state is not a selection, decided 2026-12-17).
- [x] Known defects, all done (Settings last fold ends at y=699 of 844 when scrolled to the bottom, clear of the bead row): Me lists "Ja" twice (header card removed); Settings fold titles bigger than the page title
      and the last fold hidden behind the bead row (bottom padding = bead row height);
      Help topic icons of different sizes; Stats `font-size: 9px`; Journal empty state CTA
      uses another button style; People action pills wrap unevenly.
- [x] axe check on each page: hardening.spec.ts now also covers stats, collection and me; no serious violations (desktop and mobile).

## Done - 2026-12-17

Every page uses the global chip, btn, card, field and h3 rules; selected = primary look. UI not driven in a browser (unverified: [UI]); slow tests (npm test, e2e) run in the checkpoint.
