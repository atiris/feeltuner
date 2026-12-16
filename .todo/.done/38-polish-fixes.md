# 38 - Owner's polish round: wording, toggle, notices, scrollbar, Misty steadiness

Small fixes from the owner's review on a phone (2026-12-16).

Touches: `src/content/locales/*.json`, `src/app/LiquidToggle.svelte`, `src/app/MistyNotice.svelte`,
`src/app/theme.css`, `src/app/Dock.svelte`, `src/app/dock-math.ts` (+ test).

### Step 1 - Wording, toggle, notices, scrollbar
- [x] `firstrun.hand.left/right` and every other UI text that calls the dock drop "Kvapka"
      / "the drop" as a character: name him Misty ("Misty vľavo", "Misty vpravo"; en
      "Misty on the left/right"). Feelings stay drops ("Ťukni na kvapku" in the journal etc. stays).
- [x] `LiquidToggle`: the switch pours from one state to the other: the knob stretches
      into a liquid bridge toward the target, the fill flows behind it, then it settles.
      It never passes the track's end (no overshoot past the edge, also not for one
      frame: clamp the spring or use a critically damped curve). Reduced motion: a
      plain 120 ms slide.
- [x] Every Misty notice (e.g. "Malá AI je pripravená...") closes on a click or tap
      anywhere in its box, not only on its button; keyboard: Enter/Escape as today.
- [x] Scrollbar: a thin, rounded, translucent thumb in the theme's ink on a transparent
      track (`scrollbar-width: thin`, `scrollbar-color`, and `::-webkit-scrollbar` for
      Safari/older Chrome), in light and dark; no layout shift (`scrollbar-gutter: stable`
      where pages scroll).
- [x] Check: `npm run check` green; Playwright at 390x844 measured the toggle (drop stays inside the track, scrollbar-width thin). Notice click and scrollbar look not driven by hand. Decision: stretch from the trailing edge (scale 1.3 at 20%) because a centered or late stretch passed the track end on the short 26 px travel.

### Step 2 - Misty steady on scroll and drag [opus]
- [x] While a page scrolls up or down on a phone Misty must stay where he is. Find
      why he jumps (likely `visualViewport`/`innerHeight` changes as the address bar
      hides, recomputing `dockPoint`); anchor him to the layout viewport (or ignore
      height changes during a scroll) so he does not move; he may flatten softly
      (up to ~8% squash in the scroll direction, springing back) as a reaction.
      Decision: Dock measures a hidden fixed probe (`100svh`, left/right 0) with one
      ResizeObserver instead of `innerHeight` + window resize; svh never changes as the
      address bar slides. The optional scroll squash was left out (the stage's squash is
      press-only; not worth a new stage API now).
- [x] Misty (and the page) jumps whenever the scrollbar appears or disappears (owner,
      desktop). Decision (owner, mid-step: "the black strip where the scrollbar is looks
      awful"): the gutter can only paint the flat root color, fixed layers never reach
      under it, so the root native scrollbar is hidden (`scrollbar-width: none`, no
      gutter) and `ScrollThumb.svelte` draws a 6 px translucent thumb floating on the
      liquid (brightens while scrolling, mouse-draggable, hidden idle on touch). Inner
      scroll areas keep the thin native bar. No width ever changes, so nothing jumps.
- [x] Dragging and flinging Misty overshoots far past the screen edge. Limit the
      overshoot to a soft rubber band of at most ~12 px beyond `clampToScreen`, with
      the spring bringing him back; unit test in `dock-math.test.ts`. (`rubberBand`:
      excess -> 12 * (1 - exp(-e/12)), applied per spring substep, outward speed zeroed.)
- [x] Check at 390x844 in Playwright MCP: scroll a long page (Misty still), page grow and
      shrink (no move), fling to each edge (max 1 px past the clamp box), thumb drag to
      the bottom at 1440x900. A real phone's address bar cannot be emulated headless.

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: Misty named in UI texts, pouring LiquidToggle, click-to-close Misty notices,
thin translucent scrollbars (root: floating ScrollThumb, no gutter), Misty measured
against 100svh so the phone address bar does not move him, a 12 px rubber band at the
screen edges. Left out: the optional scroll squash (not needed for steadiness). Tests
skipped for plan 17: e2e for notice click-to-close, ScrollThumb drag, Misty on scroll.
