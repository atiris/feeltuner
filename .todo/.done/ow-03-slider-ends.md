# ow-03 - Sliders drag from the very end and the thumb is never clipped

Owner (2026-12-18, verbatim): "Tiež keď ťahám slider z úplne ľavej strany tak sa mi niekedy
zasekne a nedá sa potiahnúť a niekedy ani nevidno jeho úplne ľavú časť (gulička je orezaná
okrajom asi rodičovského elementu)".

Spec: `.specify/design-rules.md` (Value track, Ends).

Touches: `src/app/Scale.svelte`, every user of it (`BodyPage`, `City`, `Compass`, `Design`,
`EntrySheet`, `kinds/DayRecord`, `kinds/IntimateRecord`, `kinds/PartnerRecord`,
`kinds/PeopleRecord`, `Lab`, `SoundSettings`) and any native `input type="range"` left.

### Step 1 - Find the cause and fix it once [opus] - done
Found (Playwright, mobile context 390x844 with CDP touch, scripts in `.playwright-mcp/ow-03/`):
- Clipping: in the composer the track sits flush (L0) in an `overflow: auto` column
  (`.kind-panel`, people `.record`), so the thumb's halo and shadow left of the track were
  cut. Fix: the track's ends are inset by radius + 8 px (`HALO`), so thumb, halo and shadow
  stay inside the track's own box in every container; afterwards >= 2 px room everywhere.
- Sticking: a touch whose first move is mostly vertical (0,40) made the browser scroll
  (`touch-action: pan-y`) and fire `pointercancel` - the drag died. Fix: the thumb has
  `touch-action: none` and a 48x48 grip; the rest of the row keeps pan-y so a vertical swipe
  over stacked scales still scrolls. After: every drag from either end moves the value.
- Clearing: "moved" meant "value changed", so a drag at the minimum pushed further left (or
  within the same step) read as the tap that clears - the thumb vanished. Now a press is a
  drag once it travels > 6 px.
- Ruled out: parent swipe handlers (drawer swipe ignores the composer; Composer's strength
  drag is on the marked drop only), text selection (mouse drags were clean).
- Native ranges replaced: `SoundSettings` volume and the `Lab` knobs use `Scale` with new
  props `optional={false}` (never cleared) and `oncommit` (the volume preview tone); values
  are rounded to the step's decimals. Spec updated (Value track: Track, Ends).
- Lab and sound e2e: `field.spec`, `settings-look.spec` green.
- [x] Load skill `machine-rules`. Inventory every slider instance (grep `<Scale`,
      `type="range"`, `role="slider"`), with the container it sits in (sheet, card, fold,
      composer panel) and that container's `overflow` and padding.
- [x] Reproduce in the Playwright MCP at 390x844 with real pointer events
      (`browser_run_code_unsafe`: `page.mouse.move/down/move/up` and a touch drag via
      `page.touchscreen` / CDP `Input.dispatchTouchEvent`), starting on the thumb at the
      minimum, on the groove left of it, and at the maximum, in each container kind.
      Log pointerdown/move/up/cancel and `lostpointercapture` on the track.
- [x] Candidate causes to confirm or rule out (decide from the log, not by guess):
      `touch-action: pan-y` letting a slightly diagonal drag become a scroll
      (`pointercancel`); a text selection or native drag starting on pointerdown (no
      `preventDefault`); a parent's swipe handler (sheet swipe-down, drawer swipe-right,
      Misty drag) taking the pointer; the tap-to-clear rule (`down.was === value`)
      firing at the minimum; the thumb's left edge (`left: 14px`, 28 px thumb, 6 px halo)
      outside a parent with `overflow: hidden/auto` and less than 20 px padding.
- [x] Fix the root cause in `Scale.svelte` (shared) and, for clipping, give the track
      enough inline room so the thumb and halo sit inside it at both ends (never a
      per-page margin hack). Replace any native range left with `Scale`.
- [x] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`,
      `npx playwright test e2e/design.spec.ts e2e/day.spec.ts`.

### Step 2 - Verify against the owner's words - done
Result (`.playwright-mcp/ow-03/verify.js`): 390x844 mouse + touch, 1440x900 mouse; design, body,
day, people, settings (every slider instance), min and max end, 5 drags each: all 5/5.
The first run found one more cause (desktop, people Warmth at max: 1/5): after one drag the
next press began a native drag of a text selection and the browser sent `pointercancel`.
Fixed with `user-select: none` on `.track`; rerun all 5/5. Sonnet read the 44 end crops: no
thumb, halo or shadow cut (six body-page crops sat under the footer band, a capture artifact).
- [x] Playwright MCP, 390x844 then 1440x900: for every slider instance, drag from the
      minimum to the middle and from the maximum to the middle with real mouse and touch
      events, five times each; every drag moves the value. Screenshot the thumb at min
      and max inside each container kind (`.playwright-mcp/ow-03/`); a sonnet subagent
      confirms in text that no thumb or halo is cut. Record the table under this step.

## Finish
`npm test`, affected e2e, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Done - 2026-12-18
Sliders drag from either end (touch-action grip, travel-based tap rule, no text selection),
the thumb and halo sit inside the track's own box, native ranges replaced by `Scale`.
Owner sentences left out: none.
