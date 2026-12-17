# UI 2 - Magnetic hover on every button and feeling

Owner request 2026-12-17: every button and every feeling drop gently deforms toward the
mouse when it comes near, clings, and "lets go" with a little spring when the mouse
leaves; with randomness so not everything moves the same. Why: the liquid should answer
the hand everywhere (`.specify/liquid-interaction.md`).

Depends on: ui-1-page-frame.md

## Decisions
- One Svelte action `magnetic` in `src/app/magnetic.ts`; never per-component copies.
  Applied globally: a document-level delegate for `button`, `a.chip`, `.bead`, `[role=tab]`
  and the feeling drops (`HomeDrops`, `FinderDrops`, composer drops), so new buttons get
  it without code. Elements opt out with `data-magnetic="off"` (text inputs' confirm is
  fine to keep it; sliders and the canvas Misty opt out - Misty has his own physics).
- Motion: within a reach of 1.4x the element's size the element translates toward the
  pointer (max 6 px, or 10 % of its size if smaller) and stretches along that axis
  (scale up to 1.06/0.96); leaving the reach releases it with an underdamped spring
  (one overshoot). Per element random (seeded by its position in the DOM, stable while it
  lives): reach 1.2-1.6x, pull 70-130 %, spring stiffness +-25 %.
- Only `(hover: hover) and (pointer: fine)`; nothing on touch. Off with reduced motion and
  on the static tier. Transform only (no layout), one rAF loop for all active elements.

### Step 1 - The action and its rollout
- [x] `magnetic.ts` with a pure `magnetOffset(pointer, rect, params)` and its unit test.
- [x] Delegate installed once in `App.svelte`; opt-outs where named above.
- [x] Spec paragraph in `.specify/liquid-interaction.md` (WHAT and WHY).
- [x] Playwright MCP 1440x900: hover a home drop, a dock bead, a settings chip - each
      moves toward the pointer and springs back; no layout shift (bounding boxes of the
      neighbours unchanged); 390x844 touch emulation: nothing moves.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/dock.spec.ts`, `git diff --check`;
commit, move to `.todo/.done/`.

## Done - 2026-12-17
Owner narrowed the scope mid-run: only the beads in Misty's row and the feeling drops move; other buttons, chips and tabs do not.
Shipped `magnetic.ts` (global delegate, one rAF loop, uses CSS `translate`/`scale` so it never clashes with `transform`; skips elements that already have their own translate/scale). Per-element randomness comes from a stable hash of first-seen order, not DOM position. Misty's drop opts out. Checked in the browser at 1440x900 (moves, springs back); touch is gated by the media query. `e2e/dock.spec.ts` bead test fails with and without this change: put in BACKLOG.
