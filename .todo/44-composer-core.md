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
- [ ] Geometry (pure, unit tested at 360x640, 390x844, 1440x900, both hands): Misty
      moves ~30% of the way to the centre and scales to ~0.75. Toward his corner (an arc
      between him and the corner): **control drops** back (one layer up), cancel, and
      confirm (enabled once a feeling is poured). Toward the centre (a wide arc): the
      **choice drops**. On the free side, opposite the controls: a search drop (lupa,
      opens plan 46's panel; until then hidden). Every target 44 px, 64 px apart.
- [ ] Start: the ring of 10 families (plan 42 `order`, family colours). Tap a family:
      it is marked, moves next to Misty and spills into its top feelings (`childrenOf`);
      the two ring neighbours stay as faint **correction drops** at the edge of the arc.
      Tap a feeling: it is marked, its label shown beside it, it moves next to Misty
      and its children unfold; its `similar` feelings stay as correction drops. A leaf
      just stays marked. Back goes one layer up.
- [ ] Misty shows "+" while something is marked; tap him: the marked feeling pours
      into him (field animation), the ring resets to families. Misty then swirls with
      the colours of all poured feelings (up to 3 streams).
- [ ] Intensity: a marked drop dragged up or down sets it (1-5, default 3), its size
      shows it, as in the old quick log.
- [ ] Kid mode: only `core` feelings, kid words, Misty's face.
- [ ] Confirm saves an entry (feelings in pour order) through the existing save path and
      shows the existing after-log; cancel discards. Context (whom, where, body, note)
      comes in plan 45.
- [ ] Keyboard: arrows move between drops, Enter picks, Escape cancels.
- [ ] Old `QuickLog`, `Tune` and `Body` stop being reachable from the UI (removed in plan 47).
- [ ] Specs: Drop tap = composer; how the layers unfold.
- [ ] Check: `e2e/composer.spec.ts` (sadness -> a child -> pour -> confirm -> in journal),
      `npm run check`, Playwright MCP at 390x844 and 1440x900, screenshots judged by a subagent.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
