# DS 10 - The body page

Owner, 2026-12-17: the whole "Telo" section is badly designed. It should show the
prototype in `D:/personalspace/FeelTuner/ideas/body-marker/`, let taps pick places and
give each a feeling, simple controls for energy, sleep quality and sleep hours, a state
and a note; saving creates a body record in the journal - one clear page. Spec:
`.specify/home-and-records.md` (Body page, Record types `body`), `.specify/design-rules.md`.

Depends on: ds-09-filter-groups.md
Design artifact: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc

## Decisions
- The design step is tagged `[design]`: the runner opens its session with `/design` and,
  from the header line `Design artifact: <URL>` that `ds-05` writes here, tells it to
  continue the chained artifact (`.specify/design-rules.md` `## Design artifact`): this
  plan's section goes in as a new version of it, never a new artifact. No header line
  (`ds-05` could not create it): create it as `ds-05` says and chain the later plans.
- The prototype is outside the repo: its root `index.html` is the latest of v01-v04
  (read it and `preview.png`). Copy only the chosen figure (SVG) into
  `src/assets/body/`; its code is rewritten in the app's components, not pasted.
  Fictional data only.
- Route `#/body` in the page frame (header `FeelTuner – Telo` / `Body`); home's
  "Telesné prejavy", the composer's `body` type (`#/new/body` from `ds-04` redirects
  here) and the menu open it. One page, no steps: figure on top (front / back toggle if
  the prototype has it), marks list under it, then energy, sleep quality, sleep hours
  (the manual's Slider / Scale from `ds-07`), state (body and need states as a
  ChipGroup), note, Save.
- A tap on the figure places a mark at the region; the mark opens a small choice of
  sensation (tight, pain, warm, cold, tingling, heavy, ...) or a feeling (the
  ChoicePanel from `ds-06`, `ring` mode) and an optional strength; a tap on a mark edits
  or removes it. Regions come from the existing region ids (`src/app/body-figure.ts`) so
  scenarios keep matching body marks; extend them if the figure is finer.
- Saving creates one `body` record (existing schema: marks, energy, sleep, states,
  note; add fields only if missing, DB version bump without migration - AGENTS.md).
  Then back to where it was opened, with the usual reward/after flow of a body record.
- Old body UI (`kinds/BodyRecord.svelte`, `BodyMap.svelte`, `BodyAfter.svelte` where
  only it uses them) is deleted; the journal still renders body records
  (`BodyFigure.svelte`).
- Artifact section "Body page": the chosen layout at 390 and
  1440 and the rejected variants. MCP missing: `[~]` with the reason, one backlog line.

### Step 1 - Design the page [opus] [design]
- [x] Read the prototype, design two or three layouts, pick one; write the decisions
      into this plan's Step 2 bullets and the spec's Body page section; artifact.
      Artifact section "Body page (ds-10)": `BodyPage` (390, interactive), `BodyMarkSheet`,
      `BodyFigure` (component), `BodyDesktop` (1440), `BodyRejected` (B: one figure with a
      front/back toggle - hides the other side's marks; C: the old steps).

### Step 2 - Build it
Decided in Step 1 (layout A, artifact section "Body page (ds-10)"):
- Figure: the prototype's two figures side by side, back left, front right, labels
  ZOZADU / SPREDU above, no toggle; both arms down (the prototype's raised back arm is
  dropped). Recoloured to the warm theme: skin `#fff6ea > #f1dcc4 > #d9b896`, top
  `#d49a62 > #9a6238`, trousers `#6e4a34 > #4b3122`, hair `#6b4a35 > #3c2819`. One
  generated SVG in `src/assets/body/` (paths from the prototype's `half` outline and
  region paths, see `BodyFigure.dc.html` in the artifact); the app draws regions on top.
- Fine spots `<view>.<part>` (front: forehead, face, neck, chest, belly-center,
  belly-left/right, left/right- shoulder, upper-arm, elbow, forearm, hand, hip, thigh,
  knee, shin, ankle, foot; back: crown, occiput, neck, upper-back, lower-back, and the
  same limbs with buttock, knee-back, calf). Each maps to a coarse `BodyRegion`: crown,
  forehead, occiput > head; face > face; front neck > throat; back neck > shoulders;
  chest > chest; upper-back, lower-back > back; belly-center > stomach; belly-left/right
  > belly; shoulder > shoulders; upper-arm, elbow, forearm > arms; hand > hands; the leg
  parts > legs. `heart` stays a region (2 scenarios use it) but the figure has no spot.
  `BodyMark` gains `spot?: string` (one or two spots: a tap on the border of two parts
  takes both, as the prototype's neighbour band); `cleanMarks` dedups by spot, not region.
- A mark carries a sensation or a feeling: `sensation?` becomes optional next to a new
  `conceptId?`, exactly one set; body stats and scenario matching read only sensation
  marks. A sensation mark glows white, a feeling mark in its feeling's hue.
- Tap an unmarked spot: it glows and the ChoicePanel (ring mode) opens titled with the
  spot ("Stred brucha · spredu"): a Scale "Sila" 1-5 (optional, `intensity`), the
  search, group "V tele" (the 9 sensations) then "Pocit" (concepts); the ring confirms
  and closes; "Odstrániť miesto" (secondary) when editing. Tap a marked spot or its row
  in the list: the same panel. No double-tap group, no Undo/Clear (each row has a
  remove bead); a "Celé telo" secondary pill toggles the `whole` mark. Max 8 marks.
- Under the figure: "Miesta  n z 8" and one 56 px row per mark (glow dot, label,
  "stiahnuté · sila 4 z 5" / "pocit: úzkosť", remove bead); empty: a dashed hint.
- Then Energia (Scale 1-5, ends vyčerpaná / plná síl), Kvalita spánku (Scale 1-5, zlá /
  výborná), Spánok (Slider 0-14 h by 0.5), Stav as two ChipGroups ("Stav": body states;
  "Potrebujem": need states), Poznámka (textarea), primary "Uložiť do denníka" full width
  at 390. Inside the page frame with Misty's row.
- 1440: figure 600 px in the left column, everything else in the right column (grid
  `600px 1fr`, gap 64, max-width 1180), Save right-aligned.
- [x] Domain: `BodyMark` `spot` / `conceptId`, optional `sensation`, `cleanMarks` dedups
      by spot, `src/domain/body-spots.ts` (spot ids `<view>.<part>` or `<view>.<left|right>-<part>`,
      two joined by `+`, region per part; paired parts carry the side in the id), `BodyLog.note`,
      consumers (journal line, AI prompt, insights, stats top, trigger match) read sensation
      marks only; tests. Decision: no generated SVG asset - the figure (outline, clothes,
      spot paths ported from the prototype, both arms down) is drawn inline from a TS
      geometry module, so the app recolours and hit-tests it directly.
- [x] Geometry module `src/app/body-spots-geometry.ts` (prototype `half` outline, spot
      paths, clothes, warm colours) + `BodyPageFigure.svelte`: two figures side by side,
      tap places/edits a mark (neighbour band: ray test as the prototype), glow white for
      a sensation / hue for a feeling, keyboard on every spot.
      Done: both figures use the same arms-down outline; neighbour band via elementFromPoint rays; visual check follows with the page.
- [x] `ChoicePanel`: option `group` (own caps header, no duplicates), `before` snippet
      (the strength Scale), secondary action ("Odstrániť miesto").
- [x] Route `#/body` (`ROUTES`, `views`, `titleKey` `new.title.body`), `BodyPage.svelte`
      (figure, marks list, energy, sleep quality, sleep hours, states ChipGroups, note,
      Save -> `logBody`, then `history.back()` or home); home button, menu entry and the
      composer's `body` kind (`chooseKind`, `syncComposerRoute` for `#/new/body`) open it;
      locale keys sk + en (spots, labels); remove `kinds/BodyRecord.svelte`, `BODY_STEPS`,
      composer `body` / `bodyStep` state and the pain panel in `Composer.svelte`, their
      locale keys and tests. `BodyMap`/`BodyAfter` stay (the after-log, entry sheet and the composer's body-of-a-feeling panel use them).
      Done: `leavePage()` in the router (back, or home after a direct load); the composer chooser and `#/new/body` replace their history entry with `#/body`; the page is a wide route (main and header 80rem) with the grid `600px 1fr`, so the 1180 px cap was dropped; no Misty row beyond the frame bead row; kids get the 5 kid sensations.
- [x] e2e (place two marks, set energy and sleep, save, the journal shows the body
      record); update `e2e/body.spec.ts` and `e2e/composer.spec.ts` body parts.
- [x] Playwright MCP 390x844 then 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
The body page `#/body` (two-figure picker, marks list, energy, sleep, states, note, save); home, menu, composer chooser and `#/new/body` open it; old body step UI removed. Left out: the 1180 px cap (the wide route frame is 80rem). Flaky under load: `private-store.test.ts` passes alone.
