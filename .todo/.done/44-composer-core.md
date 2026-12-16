# 44 - Composer: a tap on Misty unfolds feelings

The owner's new way to log: tap Misty, he glides a little from his corner toward the
middle and shrinks; feeling drops bud off him. Replaces quick log and Tune as the entry
point (Tune's questions become the search in plan 46). Mobile first, one screen.

Depends on: 42-emotion-tree.md, 43-menu-restructure.md
Touches: new `src/app/Composer.svelte` and `src/app/composer.svelte.ts` (state, pure,
tested), new `src/domain/composer.ts` (+ test), `src/app/Dock.svelte`, `src/gfx/field.ts`
(drops as field balls), `src/content/locales/*.json`, `e2e/composer.spec.ts`,
`.specify/product.md`, `.specify/liquid-interaction.md`.

### Step 1 - Layout, unfold, pour [opus]
- [x] Geometry (pure, unit tested at 360x640, 390x844, 1440x900, both hands): Misty
      moves ~30% of the way to the centre and scales to ~0.75. Toward his corner (an arc
      between him and the corner): **control drops** back (one layer up), cancel, and
      confirm (enabled once a feeling is poured). Toward the centre (a wide arc): the
      **choice drops**. On the free side, opposite the controls: a search drop (lupa,
      opens plan 46's panel; until then hidden). Every target 44 px, 64 px apart.
- [x] Start: the ring of 10 families (plan 42 `order`, family colours). Tap a family:
      it is marked, moves next to Misty and spills into its top feelings (`childrenOf`);
      the two ring neighbours stay as faint **correction drops** at the edge of the arc.
      Tap a feeling: it is marked, its label shown beside it, it moves next to Misty
      and its children unfold; its `similar` feelings stay as correction drops. A leaf
      just stays marked. Back goes one layer up.
- [x] Misty shows "+" while something is marked; tap him: the marked feeling pours
      into him (field animation), the ring resets to families. Misty then swirls with
      the colours of all poured feelings (up to 3 streams).
- [x] Intensity: a marked drop dragged up or down sets it (1-5, default 3), its size
      shows it, as in the old quick log.
- [x] Kid mode: only `core` feelings, kid words, Misty's face.
- [x] Confirm saves an entry (feelings in pour order) through the existing save path and
      shows the existing after-log; cancel discards. Context (whom, where, body, note)
      comes in plan 45.
- [x] Keyboard: arrows move between drops, Enter picks, Escape cancels.
- [x] Old `QuickLog`, `Tune` and `Body` stop being reachable from the UI (removed in plan 47).
- [x] Specs: Drop tap = composer; how the layers unfold.
- [x] Check: `e2e/composer.spec.ts` (sadness -> a child -> pour -> confirm -> in journal),
      `npm run check`, Playwright MCP at 390x844 and 1440x900, screenshots judged by a subagent.

### Progress
- Done (pure, tested): `src/domain/composer.ts` - `DropRef` (section / concept / body
  state), `layerOf(marked, audience)` -> marked + choices + corrections, `parentDrop`
  (Back), `pour` (repeat moves to the end), `entryParts`, `canConfirm`;
  `src/app/composer-math.ts` - `composerLayout` (Misty, back/cancel/confirm on an arc
  toward his corner, search, marked spot toward the centre) and `arcSlots(n)` (choices,
  corrections at the ends, on arcs 84 px apart toward the centre, +-100 deg).
- Decision: the plan's `composer.svelte.ts` "state, pure, tested" is split like dock and
  tune: pure layers in `domain/composer.ts`, pure geometry in `app/composer-math.ts`,
  `app/composer.svelte.ts` holds only reactive state (open, marked, poured, intensity).
- Decision: the layer is derived from the marked drop alone (its ancestry gives Back), so
  a correction tap simply marks that drop; a leaf keeps its siblings on the arc.
- Decision: kids start on the 8 core feelings directly (a family layer with one feeling
  in it is an empty tap); no body section for kids (body and needs come in plan 45).
- Decision: confirm needs at least one feeling; a poured body state goes to `bodyStates`.
- Decision: choices are 84 px apart (a drop plus its label); every choice shows its name
  below it (short family labels would need new keys; the full `family.*.name` wraps).
- Decision: the search spot is the ring point farthest from the controls and the marked
  drop ("opposite the controls" points at the centre on desktop, where the marked drop is).
- Done (session 2): `field.ts` veil - `veil()`/`unveil()`, `shown` (renderers draw it),
  veiled balls skipped by `hit`, `pools`/`nearest` and repulsion against shown ones, and
  not counted against `capacity` (tested); `app/composer.svelte.ts` - state (open,
  marked, intensity, poured, `screen` the dock must publish), `composerGeometry()`
  (module `$derived` layout from dock side + `gfx.params.radius`), `openComposer`
  (veils) / `closeComposer` (unveils), `mark`, `dropLab` (family / concept / pale body
  water), `pourMarked` (adds to poured, `currentStage().pour` from `layout.marked`, resets
  the ring); `quick-log.ts` - shared `logEntry(feelings, bodyStates, from, hooks)`,
  `logFeeling` wraps it. Not yet used by any view.
- Decision: Misty's shrink is a third spring in Dock's frame loop (`ss`, to MISTY_SCALE
  while open) published as a new `gfx.shrink`; CanvasLayer pushes `radius * shrink` to
  the stage (params are not persisted, so no stored radius is touched). Long press goes
  (no `LONG_PRESS_MS`, `press` loses `long`/`timer`); `move` ignores drags while open.
- Decision: a tap on the marked drop also pours it (the keyboard path, Misty sits outside
  the dialog); Up/Down on the focused marked drop set the strength, other arrows move.
- Decision: N opens the composer from App's shortcut handler; `routes.ts` SHORTCUTS loses
  `n` (update `routes.test.ts`).
- Done (session 3, `npm run check` + unit tests + `e2e/dock.spec.ts` green, NOT yet seen
  in a browser): `Composer.svelte` (lazy, mounted in App while `composer.open`; dialog,
  `.ui` faded + `inert`; field balls per drop spilled from the marked spot, drained into
  Misty; 44 px clear buttons with labels; back / cancel / confirm glass beads; strength
  drag + Up/Down; tap on the marked drop pours; streams orbit in Misty; confirm ->
  `logEntry` -> `AfterLog` in a panel, Escape / done closes); Dock (tap opens / pours, "+"
  bead and `aria-label` "Pour into Misty" while a pourable drop is marked, menu hidden and
  drag off while open, third spring `ss` -> `gfx.shrink`, long press and the flood
  transition gone); `gfx.shrink` + `drawnParams()` in stage; N opens it; City /
  JournalEntries / Stats "log" chips open it; locale keys `composer.*`.
- Decision: the state module is `composer-state.svelte.ts` (like `dock-state`):
  `composer.svelte.ts` and `Composer.svelte` collide on a case-insensitive disk.
- Decision: `composer.after` (entry saved, its optional steps show): Misty goes home at
  full size (`composing()`), the dialog shows the existing `AfterLog`.
- Done (session 4): `e2e/composer.spec.ts` (loss -> its 2 ring-neighbour corrections ->
  sadness -> grief -> back -> Up sets 4 -> pour -> confirm -> after-log -> journal row),
  green on both projects. Browser pass: a sweep of all 48 layers at 390x844 and
  1440x900 checking targets on screen, labels on screen, 2-line labels and labels
  over other targets, clean after the fixes. Fixed: Escape did not close the after-log
  (the confirm button unmounted, focus fell to body; now focus returns to the dialog);
  a label at the screen edge ran off it (`--shift` clamps it); labels of neighbouring
  arcs and of steep neighbours on one arc overlapped (`arcSlots` checks a label
  footprint, `collide`, against inner arcs and widens an arc's step; unit test);
  stronger label halo; the view behind fades to 0.1 with a 2 px blur.
  Specs: `product.md` 3. is the Composer (Quick log gone), the Drop tap opens it;
  `liquid-interaction.md` describes the composer's liquid (no long press any more).
- Decision: sadness's `similar` are all its own children, so its layer has no
  corrections; the e2e checks corrections at the family layer.
- Decision: composer labels are capped at 12.5 px (`min(0.78rem, 12.5px)`, regular
  weight): the root font grows to 17.6 px on desktop, and bigger or bolder labels wrap
  to 3 lines ("Potrebujem sa vyrozprávať") and cover the next drop. The geometry stays
  in px; scaling it with the viewport is the backlog entry on the desktop composer.
- Visual review (subagent) also asked for: larger visible choice pools, the "+" away
  from the marked drop, true concentric arcs and a wider desktop layout. Not done
  here: the pools follow the plan (44 px clear targets over smaller pools), the desktop
  layout went to the backlog.
- Note: `e2e/dock.spec.ts` failed once on desktop in a parallel run and passed alone.
- Finish: e2e `city` and `journal` followed the composer (chips are buttons, the journal composes through it); the journal list reloads when the composer closes (it stayed stale after an in-place save).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Composer core shipped: Misty unfolds the family ring, feelings and corrections, pour, strength, kid mode, confirm -> after-log, keyboard, specs, e2e. Check, tests, build and e2e green (`whole.spec.ts` flaked once in a parallel run, green alone). Left out: desktop composer layout scaling (already in BACKLOG.md).
