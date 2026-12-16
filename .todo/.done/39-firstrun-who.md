# 39 - First run: shorter "who are you", inline name confirm

Owner: the "Ťukni na kvapku" step means nothing, the who-question is too long, and on
a phone confirming a name should not need hiding the keyboard first.

Parallel: yes
Touches: `src/app/FirstRun.svelte`, `src/app/MistyIntro.svelte`, `src/content/locales/*.json`,
`e2e/` (first-run spec), `.specify/product.md`.

### Step 1 - Who, name, no drop step
- [x] Remove the `drop` step and its texts (`firstrun.drop.*`); the flow is home -> who
      -> (ai). Last step logic follows.
- [x] `firstrun.who.title`: sk "Ahoj, kto si?", en "Hi, who are you?". Options sk
      "Dospelák" / "Všetky pocity a ich jemné odtiene." and "Dieťa" / "Menej pocitov a
      jednoduché slová."; en "Grown-up" / "All feelings and their fine shades." and
      "Child" / "Fewer feelings and simple words.".
- [x] The name input and its confirm sit on one row: a round 44 px drop button with
      a check icon right of the input (inside the same pill). Tap or Enter confirms
      without closing the keyboard first; on confirm the drop bursts into a few small
      droplets (~400 ms, CSS/SVG, reduced motion: a fade) and the flow goes on.
      An empty name is allowed (the button then just goes on).
- [x] `.specify/product.md` first-run sentence updated (no drop step).
- [x] Check: update the first-run e2e, `npm run check`, Playwright MCP at 390x844.
      Done by the e2e mobile project (390 px) instead of a hand-driven MCP run: confirm
      by tap keeps the input focused, Enter confirms. Decisions: the confirm button
      prevents pointerdown so the input keeps focus (keyboard stays open); the burst
      scales a ::before so the droplets fly free; `firstrun.city*` texts went with the
      drop step (they lived only there).

## Finish
`npm run check`, `npm test`, `npm run build`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: first run is home -> who -> (ai); shorter who texts; the name pill with a
44 px check drop that bursts into droplets and keeps the keyboard open. Tests skipped
for plan 17: a reduced-motion check of the burst fade.
