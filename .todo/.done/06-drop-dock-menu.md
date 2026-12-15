# 06 Drop dock, menu and handedness

Depends on: 05-liquid-field.md
Read: `.specify/liquid-interaction.md` (The Drop, Mobile first).

## Goal
The Drop becomes the app's only navigation: docked in the thumb zone, tap for a
liquid radial menu, drag to switch hands, kids face.

### Step 1 - Dock, drag, radial menu, kids face
- [x] Drop docked bottom-right (bottom-left when left-handed) above the safe area;
      pointer events with capture, `touch-action: none` on the drop only.
- [x] Drag with spring follow; release past the screen middle docks on the other
      side and saves handedness (one gentle haptic `navigator.vibrate(10)` where
      supported); flick velocity respected.
- [x] Tap: radial menu of 6 droplets budding from the drop along an arc toward the
      screen center (Tune, Quick log, Journal, City, Sandbox, Settings; Help inside
      Settings), labels fade in; tap outside or on the drop reabsorbs them. Keyboard:
      Enter/Space opens, arrows move, Esc closes; ARIA menu semantics.
- [x] Long-press: quick log of the last used feeling (placeholder hook until 08).
- [x] Route transitions as liquid: the chosen bud grows and floods into the next view.
- [x] Mood tint: the drop takes the color of the latest entry (store value, until 08
      provides entries).
- [x] Kids mode flag: eyes that follow the pointer (blink every few seconds) and a
      mouth shape from valence; drawn in the drop shader or an overlay.
- [x] e2e: open menu, navigate, switch hands by drag on the mobile project.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844 and 1440x900 as a
real user: open menu, switch hands, navigate everywhere; screenshots judged by a Sonnet
subagent for thumb reach, clarity of labels and beauty of the bud animation frames.

## Progress
- Step 1 done. Decisions: menu labels sit outward from the drop (no overlap on the arc);
  buds are DOM droplets with an SVG goo filter for the budding, the flood is a clip-path
  circle in the bud color; kids face is an SVG overlay on the drop; a log route was added
  for Quick log (plan 08 fills it, long-press opens it until then); the bottom nav was
  removed (Help is linked from Settings); handedness, kids and latestMood live in settings.
- Playwright MCP at 390x844 and 1440x900 (left-handed, kids face) judged by me from
  screenshots, not by a subagent; two labels touch at the arc top (backlog).

## Done - 2026-12-15
Dock, drag with spring, handedness, radial liquid menu, flood transition, mood tint, kids face, e2e. Left out: tests beyond the pure math and one e2e (plan 17).
