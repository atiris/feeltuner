# Welcome wizard 1 - frame and steps 1-4b

WHAT: rebuild the first run as the step wizard of the canvas
https://claude.ai/artifact/72TJxYH4bzc4GS5PbVnWxR (frames 1, 2, 2b, 3, 4, 4b) on the
patterns in `.specify/design-rules.md` "Welcome wizard" and `.specify/ai-support.md`
"Offered in the welcome". WHY: the owner designed the flow; today `FirstRun` crams
vocabulary and name into one step and asks AI with two buttons at the end.
Affected: `src/app` (`FirstRun`, `WhoStep`, `NamePill`, `MistyIntro`, `first-run.svelte.ts`),
locales `en`/`sk`, `e2e/firstrun.spec.ts`. No DB or contract change.

## Decisions

- Steps: `lang` (MistyIntro as today) -> `start` (2: two chip-cards "Obnova zo zálohy" /
  "Vytvoriť nový profil"; restore opens 2b) -> `name` (3) -> `vocab` (4) -> `ai` (4b,
  only when `ai.ready && ai.runtime !== null && !ai.enabled`) -> account (5, added by
  `welcome-2-account.md`; until then `ai`/`vocab` is the last step and Continue finishes).
- 2b restore: today's three restore paths (own storage, relay, file) in one panel, as in
  the canvas frame: relay sign-in fields (`RelaySettings restore fresh`), "alebo",
  file restore as a secondary pill; own storage stays when `storageProviders()` is non-empty.
- 3: the panel "Hlavný profil tohto zariadenia", the 15 px explanation of child profiles,
  `NamePill` (required, Enter or check bead). No picture, no drop diagram.
- 4: `WhoStep` without the name: the two vocabulary cards; with complex picked, a
  "Rozšírenia" caps label and two settings rows with `LiquidToggle`: Partnerský život
  (feature `partner` + `sharing`) and Ukotvenie dňa (feature `anchors`, hint
  "Najlepšie momenty, úspechy a vďaka"), both on by default; under them the 13 px line
  "Ostatné možnosti nájdeš v Môj profil › Doladenie." (`me.tuning` label). Simple hides the
  rows. Features are written only when the welcome finishes, like the vocabulary.
- 4b: toggle rows per offered runtime (browser model: on by default; local: name and
  size from `MODEL_NAME`/`ai.size`, off), at most one on; Continue calls `enableAi`
  for the picked one (pick the runtime if `ai-state` allows; if it only offers the
  detected runtime, show only that row and note it in `## Done`).
- Frame: a `WelcomeFrame` (or the `FirstRun` markup) with the top row (Back left from
  step 2, Skip right, the existing quiet `.skip/.link` style) and the panel; Back keeps
  `name`, `simple`, toggles. Panel radius `--r-sheet`, title 26 px display font.
- Misty's bubble: a welcome variant of `MistySays` above Misty at home (one line per
  step, `role="status"`): 3 "Začneme od nuly. Teším sa.", 4 "Neskôr to zmeníš v
  Nastaveniach.", 4b "Návrhy fungujú aj bez modelu."; English written natively.
  Reuse `MistySays` with a home anchor if its `at` fits, else a small `MistyBubble`.

### Step 1 - Wizard frame and steps 2-4b
- [x] Frame, top row, Back/Skip, Misty bubble; step list and restore panel (2, 2b)
- [x] Name step (3), vocabulary + extension toggles (4), AI toggles (4b); apply on finish
- [x] Locales en/sk; remove dead keys and styles (`firstrun.ai.yes/no` if unused)
- [x] `e2e/firstrun.spec.ts`: new path start -> name -> vocab -> ai -> home, Back keeps name;
  check 390x844 then 1440x900 with the playwright MCP
- [x] `npm run check`, `npx vitest run src/app`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-18

Shipped: the step wizard `lang -> start -> name -> vocab -> ai` with Back/Skip, the restore panel (own storage, relay sign-in, file), required name step with the child-profile note, vocabulary cards with the partner/anchors toggles (written on finish), the AI toggle step and Misty's welcome lines (`MistySays` above his home). Locales en/sk, `firstrun.ai.yes/no` removed, `e2e/firstrun.spec.ts` and the relay restore spec follow the new path.

Decisions: `ai-state` detects a single runtime, so 4b shows only that runtime's row (on by default). The name step no longer keeps the keyboard open on confirm (it moves to the next step), so that e2e assertion was dropped. A tall vocab panel scrolls inside the card so Misty's line never overlaps it (checked 390x844, 1440x900).

Left out: `e2e/relay.spec.ts` "wiped phone restores it" fails before the welcome part (`relay-backup-as`), also without this change; the existing flaky-e2e backlog entry covers it, so the relay restore panel in the welcome is covered only by the file restore test.
