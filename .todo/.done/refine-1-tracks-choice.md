# Refine 1 - one track header, multi-choice footer

WHAT: every value track reads "Title · value · step" with its ends under it, and the
multi-choice panel confirms from a fixed footer. WHY: owner 2026-12-19; rules in
`.specify/design-rules.md` "Value track" (One header for every track) and "Choice panel"
(Multi-choice with the confirm ring). Affected: `src/app/Scale.svelte`, its users,
`src/app/ChoicePanel.svelte`, `src/app/Design.svelte`, locales `en`/`sk`. No DB change.

## Decisions

- `Scale` builds the header itself: name, then " · " + value text when set (the level
  word, or `format(v)`), then " · n/N" only when `levels` is given. Unset: " · " +
  `unsetText` prop, default the new key `scale.unset` ("Nevybrané" / "Not chosen"). The
  right-aligned value slot goes away. `bare` tracks keep no header (their row names them).
- Ends under every track: `ends` if given, else the first/last `levels` word, else
  `format(min)` / `format(max)`. Sleep (`BodyPage`) and every other hours/amount track
  pass `unsetText` ("Nenastavený" / "Not set", key `bodypage.sleep.unset`) and a short
  `format` for the ends ("0 h", "12 h"); check `aria-valuetext` says the same words.
- Tracks that always have a value (`optional={false}`: Lab, sound) never show the unset
  word. Review every `<Scale` user (BodyPage, BodySpotPanel, City, Compass, Design,
  EntrySheet, DayRecord, IntimateRecord, PartnerRecord, PeopleRecord, Lab,
  SoundSettings) and drop own headers or end labels they render around it.
- `ChoicePanel` with `multiple`: no ring in rows; a footer under the list (inside the
  sheet, above the keyboard like the search pill rule) with `choice.count` ("Vybrané: {n}"
  / "Selected: {n}") left and the solid `GlassBead` check (`choice.confirm`, testid
  `choice-ring` kept) right; Enter confirms. Single `ring` mode stays as it is.
- `#/design`: the scale section shows a word scale set and unset and the sleep slider
  unset; the choice section a multi panel.

### Step 1 - Track header and ends, multi-choice footer
- [x] `Scale` header, unset word, ends; locales en/sk (Slovak written natively)
- [x] Every `Scale` user reviewed and aligned
- [x] `ChoicePanel` multi footer; its callers unchanged in API
- [x] `#/design` sections updated
- [x] Fix e2e that read the old value slot or the ring row; one e2e: a multi panel
  unmarks the last row and still confirms from the footer
- [x] Playwright MCP 390x844 then 1440x900: `#/design`, body page sleep, a multi panel
- [x] `npm run check`, `npx vitest run src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.
Progress (2026-12-19): done. Decisions: bare tracks keep no header (ends only); `marks` prop removed (ends cover the numbers); City ends are the first/last day. Journal bead icon is now a quill (owner). Pending: full npm test and e2e.

## Done - 2026-12-19

Shipped: one track header with unset word and ends, multi-choice footer with count and confirm bead, design sections, quill icon for the journal bead (owner request). Full e2e: only the relay test (backlog) and the flaky offline smoke test fail; offline smoke passes alone on mobile and is intermittent on desktop.
