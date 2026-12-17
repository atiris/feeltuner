# Spec audit 2026-12-17: the app against wellbeing.md and home-and-records.md

Owner's question: does the app drift from `.specify/wellbeing.md` and
`.specify/home-and-records.md`? Method: each promise checked in the code (two read-only
audit passes) and the UI promises in the running app at 390x844 and 1440x900
(Playwright MCP, Slovak profile). Verdicts: ok / partly / deviation / planned (a queued
`ds-*` plan already builds it). Paths under `src/`.

## Summary

The app follows both specs closely: the diary, dictation, anchors, sources patterns,
boundaries, parking, compass, scenario library, trajectory triggers, recommendation log,
day rating, partner and intimate privacy, profile lock, phrase search and most of home
match. The gaps are (1) work already queued (`ds-02` ... `ds-11`), (2) a handful of
small deviations now in three fix plans, (3) spec text that was outdated or
self-contradicting, corrected in this commit.

## home-and-records.md

| Section | Promise | App | Verdict | Where |
|---|---|---|---|---|
| Home | Misty centred at the bottom, no handedness | centred above the safe area | ok | `app/dock-math.ts:19` |
| Home | dragging only wobbles him back | drag anywhere, springs back, dropped on a feeling opens its card | spec fixed | `app/Dock.svelte:164` |
| Home | first run: gather in feeling colours, language, Continue | as described | ok | `app/MistyIntro.svelte:42` |
| Home | five basic drops 3+2, 76 px, 14 px labels, one tap, centred | measured 72-77 px, 14.1 px labels, centred | ok | `app/HomeDrops.svelte:24` |
| Home | "Telesné prejavy" entry, no "Iný pocit alebo záznam" | the old entry is still shown, no body entry | planned ds-03 | `app/HomeDrops.svelte:88` |
| Home | desired direction line | shown when a desired state is set | ok | `app/Home.svelte:152` |
| Home | city not on home | not on home | ok | `app/Home.svelte` |
| Home | per-family animations, timings, stagger, off when still | matches; fear is a slow 6 s sweep | partly, planned ds-03 | `app/HomeDrops.svelte:192` |
| Home | finer shades move like their basic feeling | only the five home drops animate | planned ds-09 | `app/FinderDrops.svelte` |
| Home | ring until the first tap, 1.45x, 3.2 s | matches | ok | `app/Dock.svelte:443` |
| Home | bead row order, every route but the lab | matches | ok | `app/dock-math.ts:56` |
| Home | row spreads to 1.8x at 900 px | clear room 14 px -> 25 px at 1440 (measured) | ok, wording clarified | `app/dock-math.ts:31` |
| Home | search/filter from another route go home with the sheet | matches | ok | `app/Dock.svelte:74` |
| Home | filter chips AND, count, clear | OR inside a group, AND across; filter bug | planned ds-02, ds-09 | `domain/filter.ts:40` |
| Home | twelve everyday feelings (nine for a child) | twelve while the filter is open | ok, wording clarified | `app/finder-ids.ts:4` |
| Home | search pill above keyboard, family name, tap marks in composer, close 3 ways | matches | ok | `app/FinderSheet.svelte:31` |
| Home | children's drops, talk requests, help calls above the drops | matches | ok | `app/Home.svelte:116` |
| Page frame | fixed header, glass bead, `<context> – <place>` in Bricolage | matches (h1 22.6 px Bricolage), clear band | ok | `app/PageHeader.svelte` |
| Page frame | opaque footer band, content column on the header's edge | missing; content about one `--space` right of the bead | planned ds-03 | `app/App.svelte:199` |
| Menu | groups and order | matches, plus compass, desired, park | ok | `app/MenuDrawer.svelte:56` |
| Menu | rate the day, lock | both exist in code, neither in the menu; nothing in the UI locks | deviation -> ds-01-fix-1 | `app/lock-state.svelte.ts:22` |
| Menu | settings | eight section items; owner 2026-12-17: one item | spec changed -> ds-01-fix-1 | `app/MenuDrawer.svelte:48` |
| Menu | kid list, closing, focus | matches | ok | `app/MenuDrawer.svelte:140` |
| Tilt | sheen on Android, off on iOS, pointer on desktop | matches | ok | `app/tilt.svelte.ts:95` |
| Tilt | city parallax | nothing reads the tilt for a city layer (the city left home) | spec fixed | `app/tilt.svelte.ts:12` |
| Tilt | off on the still tier | only when the user picks it; an automatic fall to static keeps the sheen | partly -> ds-01-fix-2 | `gfx/static-stage.ts:79` |
| Composer | `#/new` route and header | overlay, no route | planned ds-04 | `app/App.svelte:155` |
| Composer | talk position, bubble above, city fades, picker/mixer above, types below | matches | ok | `app/composer-math.ts:65` |
| Types | `people` instead of `family` + `around` | still `family`, `around` | planned ds-11 | `domain/composer.ts:228` |
| Types | partner: adults, 3 needs each, air 1-5, sealed, no reward | matches | ok | `domain/share.ts:20` |
| Types | intimate "feelings: any one" | has no feelings (desire, activity, satisfaction) | spec fixed to "none" | `domain/intimate.ts:9` |
| Types | body on the body page with a note | composer steps, no note | planned ds-10 | `domain/composer.ts:238` |
| Day | one per day, edit, past days, defaults, digits, notes, patterns, city apart | matches (`calm`, `focus` added by wellbeing.md) | ok | `domain/day.ts` |
| People | group hierarchy | two fixed circles | planned ds-11 | `domain/people.ts:4` |
| Partner/sex | record-sex switch, no second PIN, hidden in kid/guest, share one item | matches | ok | `app/PrivateRecords.svelte` |
| Lock | 5 min default, 1/5/15/60, background | matches; set on the profile page | ok, spec fixed | `app/Profiles.svelte:172` |
| Needs | pickable, found by search | matches | ok | `app/FinderDrops.svelte:39` |
| Body page | `#/body` | missing | planned ds-10 | - |
| Local model | word matching always, model <= 3 validated ids, phrase not stored | matches | ok | `ai/suggest.ts:93` |

## wellbeing.md

| Section | Promise | App | Verdict | Where |
|---|---|---|---|---|
| Rules | every datum feeds advice | env, sources, compass, calm, anchors, partner `miss` feed rules or patterns; **focus** feeds only the desired check; partner **`give`** feeds nothing; load and anchors never reach the model prompt | partly -> ds-01-fix-2, backlog | `domain/parking.ts:100`, `ai/prompt.ts:122` |
| Rules | every datum: diary, parked thoughts, boundaries | free text never reaches rules or model, on purpose | spec fixed (exempt) | - |
| Rules | each part can be turned off | switches for all parts but the partner record (vocabulary cannot be) | partly -> ds-01-fix-2, spec fixed | `domain/profile.ts:14` |
| Rules | Misty asks one thing at a time | anchors one by one; day digits, sources and env chips on one sheet | partly -> ds-07 | `app/kinds/DayRecord.svelte:53` |
| Vocabulary | 130-140 concepts, 3 levels, additions, kid core | 132, all eight additions | ok | `content/model.json` |
| Partner | called "Relationship needs" / "Vzťahové potreby" | no such label in either locale | deviation -> ds-01-fix-2 | `content/locales/en.json:2975` |
| Partner | miss / give from one set of ten, intimate only with record sex | matches | ok | `domain/partner.ts:9` |
| Diary | encryption, 20 000, no-PIN note, adults only, 2 s autosave, empty deleted, lock drops key, journal list and in-memory search | matches (kid-mode switch already in backlog) | ok | `app/kinds/DiaryRecord.svelte` |
| Diary | on-device dictation, interim greyed | matches; interim shown in the footer, not at the caret | ok | `app/dictation.svelte.ts:49` |
| Anchors | rows, shelf, own win after 3+ low days by rules | matches | ok | `domain/whatnow.ts:59` |
| Sources | tags on the day record and any entry | day record only | deviation, backlog (existing) | `app/kinds/DayRecord.svelte:147` |
| Sources | "n of m" patterns, Boundary now, lasting boundaries | matches (e2e in backlog) | ok | `domain/insights.ts:110` |
| Mental load | calm, focus, park thoughts, exercises as scenarios | matches (step actions in backlog) | ok | `domain/parking.ts` |
| Environment | six chips | matches | ok | `domain/compass.ts:6` |
| Values | compass 3-5 values | only the maximum is enforced (`VALUES_MIN` unused) | partly -> ds-01-fix-2 | `app/Me.svelte:203` |
| Values | weekly bead on the chosen day | matches | ok | `app/Home.svelte` |
| Scenarios | one file per scenario, schema | matches; the field is `for` | ok, spec fixed | `content/scenarios/index.ts` |
| Scenarios | intent, avoid_when, dated sources per file | `intent` empty in 30 of 58, `sources` missing in 24, `avoid_when` in 23 | partly -> ds-01-fix-3 | `content/scenarios/*.json` |
| Scenarios | 15+ new beyond 37 | 58 files, 21 new | ok (`ai-support.md` count fixed) | - |
| Scenarios | trajectory triggers, recommendation log, model counts only, fixtures, dev eval | matches | ok | `domain/trajectory.ts`, `data/reco-log.ts` |

## Spec text corrected in this commit

- `home-and-records.md`: drag springs back and still opens a feeling's card (agrees with
  `product.md` and `liquid-interaction.md`); animations belong to the five basic
  feelings, not the appraisal families; spread rule names the clear room; twelve
  feelings only while the filter is open; tilt has no city parallax; intimate records
  have no feelings; lock delay is set on the profile page; menu has one Settings item
  (owner, 2026-12-17) and the stale "join when they exist"; People paragraph tidied.
- `product.md` 1.: home without the city, four beads with the menu in the row, first
  run with feeling colours and the language step; one Settings item.
- `design-rules.md` Home row: the spread rule instead of 16/60 px, the page frame
  header instead of "only the wordmark", talk position full size.
- `wellbeing.md`: rule 1 applies to structured data, private free text is exempt; the
  vocabulary has no switch; `audience` is the `for` field.
- `ai-support.md`: 58 scenarios, 21 research-based.
- `emotion-model.md` way-out feelings: offered in the composer's picker (home keeps its
  five drops); built by `ds-04`.

## Where the deviations went

- `ds-01-fix-1` (menu and first run): one Settings item, rate the day, lock; the
  first-run language question gets a universal language icon and a wider panel
  (owner, 2026-12-17); the hardening language e2e.
- `ds-01-fix-2` (advice data): focus in the load signal, partner `give` as a pattern,
  "Relationship needs" label, compass minimum 3, a `partner` switch, tilt off on an
  automatic still tier.
- `ds-01-fix-3` (scenario metadata): intent, avoid_when and dated sources.
- Bullets added: `ds-02` (filter and dock e2e), `ds-03` (Misty under the content,
  home-city e2e), `ds-04` (way-out in the picker, composer search overlap), `ds-07`
  (day record asks one thing at a time), `ds-17` (Misty 80 px, finder sheet recipe).
- Backlog: the model-prompt line now also names load and anchors.
