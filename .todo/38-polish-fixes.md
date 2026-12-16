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
- [ ] While a page scrolls up or down on a phone Misty must stay where he is. Find
      why he jumps (likely `visualViewport`/`innerHeight` changes as the address bar
      hides, recomputing `dockPoint`); anchor him to the layout viewport (or ignore
      height changes during a scroll) so he does not move; he may flatten softly
      (up to ~8% squash in the scroll direction, springing back) as a reaction.
- [ ] Misty (and the page) jumps whenever the scrollbar appears or disappears (owner,
      desktop). With Step 1's `scrollbar-gutter: stable` on the root and Misty placed
      against a width that ignores the scrollbar (`Dock.svelte` re-measures on it today),
      neither may move when a page grows or shrinks past the fold.
- [ ] Dragging and flinging Misty overshoots far past the screen edge. Limit the
      overshoot to a soft rubber band of at most ~12 px beyond `clampToScreen`, with
      the spring bringing him back; unit test in `dock-math.test.ts`.
- [ ] Check at 390x844 in Playwright MCP (scroll a long page, drag and fling to each edge).

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.
