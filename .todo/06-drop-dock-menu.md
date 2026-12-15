# 06 Drop dock, menu and handedness

Depends on: 05-liquid-field.md
Read: `.specify/liquid-interaction.md` (The Drop, Mobile first).

## Goal
The Drop becomes the app's only navigation: docked in the thumb zone, tap for a
liquid radial menu, drag to switch hands, kids face.

### Step 1 - Dock, drag, radial menu, kids face
- [ ] Drop docked bottom-right (bottom-left when left-handed) above the safe area;
      pointer events with capture, `touch-action: none` on the drop only.
- [ ] Drag with spring follow; release past the screen middle docks on the other
      side and saves handedness (one gentle haptic `navigator.vibrate(10)` where
      supported); flick velocity respected.
- [ ] Tap: radial menu of 6 droplets budding from the drop along an arc toward the
      screen center (Tune, Quick log, Journal, City, Sandbox, Settings; Help inside
      Settings), labels fade in; tap outside or on the drop reabsorbs them. Keyboard:
      Enter/Space opens, arrows move, Esc closes; ARIA menu semantics.
- [ ] Long-press: quick log of the last used feeling (placeholder hook until 08).
- [ ] Route transitions as liquid: the chosen bud grows and floods into the next view.
- [ ] Mood tint: the drop takes the color of the latest entry (store value, until 08
      provides entries).
- [ ] Kids mode flag: eyes that follow the pointer (blink every few seconds) and a
      mouth shape from valence; drawn in the drop shader or an overlay.
- [ ] e2e: open menu, navigate, switch hands by drag on the mobile project.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844 and 1440x900 as a
real user: open menu, switch hands, navigate everywhere; screenshots judged by a Sonnet
subagent for thumb reach, clarity of labels and beauty of the bud animation frames.
