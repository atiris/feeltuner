# ow-03 - Sliders drag from the very end and the thumb is never clipped

Owner (2026-12-18, verbatim): "Tiež keď ťahám slider z úplne ľavej strany tak sa mi niekedy
zasekne a nedá sa potiahnúť a niekedy ani nevidno jeho úplne ľavú časť (gulička je orezaná
okrajom asi rodičovského elementu)".

Spec: `.specify/design-rules.md` (Value track, Ends).

Touches: `src/app/Scale.svelte`, every user of it (`BodyPage`, `City`, `Compass`, `Design`,
`EntrySheet`, `kinds/DayRecord`, `kinds/IntimateRecord`, `kinds/PartnerRecord`,
`kinds/PeopleRecord`, `Lab`, `SoundSettings`) and any native `input type="range"` left.

### Step 1 - Find the cause and fix it once [opus]
- [ ] Load skill `machine-rules`. Inventory every slider instance (grep `<Scale`,
      `type="range"`, `role="slider"`), with the container it sits in (sheet, card, fold,
      composer panel) and that container's `overflow` and padding.
- [ ] Reproduce in the Playwright MCP at 390x844 with real pointer events
      (`browser_run_code_unsafe`: `page.mouse.move/down/move/up` and a touch drag via
      `page.touchscreen` / CDP `Input.dispatchTouchEvent`), starting on the thumb at the
      minimum, on the groove left of it, and at the maximum, in each container kind.
      Log pointerdown/move/up/cancel and `lostpointercapture` on the track.
- [ ] Candidate causes to confirm or rule out (decide from the log, not by guess):
      `touch-action: pan-y` letting a slightly diagonal drag become a scroll
      (`pointercancel`); a text selection or native drag starting on pointerdown (no
      `preventDefault`); a parent's swipe handler (sheet swipe-down, drawer swipe-right,
      Misty drag) taking the pointer; the tap-to-clear rule (`down.was === value`)
      firing at the minimum; the thumb's left edge (`left: 14px`, 28 px thumb, 6 px halo)
      outside a parent with `overflow: hidden/auto` and less than 20 px padding.
- [ ] Fix the root cause in `Scale.svelte` (shared) and, for clipping, give the track
      enough inline room so the thumb and halo sit inside it at both ends (never a
      per-page margin hack). Replace any native range left with `Scale`.
- [ ] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`,
      `npx playwright test e2e/design.spec.ts e2e/day.spec.ts`.

### Step 2 - Verify against the owner's words
- [ ] Playwright MCP, 390x844 then 1440x900: for every slider instance, drag from the
      minimum to the middle and from the maximum to the middle with real mouse and touch
      events, five times each; every drag moves the value. Screenshot the thumb at min
      and max inside each container kind (`.playwright-mcp/ow-03/`); a sonnet subagent
      confirms in text that no thumb or halo is cut. Record the table under this step.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").
