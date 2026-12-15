# 17b Play and ease - simple, readable, beautiful

Depends on: 17-hardening-tests.md
Read: `.specify/product.md` (Product principles: feels like a game),
`.specify/liquid-interaction.md`.

## Goal
The app now does a lot; make it feel light: a first-time user understands every
screen without help, text reads at a glance, and the liquid is so pretty and
responsive that people touch it just to play. Complexity stays available, never in
the way. Nothing goes to `BACKLOG.md`; every finding is fixed here.

### Step 1 - Audit as a newcomer [opus]
- [ ] Playwright MCP at 390x844 (EN, SK, kid mode) as someone who never saw the app:
      for each screen count choices visible at once, taps to the goal, places where
      one would hesitate, text that is small, low contrast or too long, and spots
      where the liquid feels dead (no response to touch, abrupt changes).
- [ ] A Sonnet subagent judges screenshots for visual quality (composition, depth,
      light and refraction, color harmony, typography, spacing, polish of edges and
      shadows, kid face contrast) and for "want to play" appeal; scores 1-5 per view.
- [ ] Decide and write into this plan under `## Decisions`: per screen what to hide
      behind "more" or a gesture, what to shorten or enlarge, where to add playful
      liquid responses (idle wobble, splash on tap, drops that can be flicked and
      merged on Home, satisfying save spill), ordered by impact.

### Step 2 - Simplify and beautify
- [ ] Implement the decisions; texts EN + SK written natively and shorter;
      minimum text size 16 px for body copy, contrast AA everywhere.
- [ ] Re-run the audit; every view scores >= 4 on visual quality and appeal, or the
      reason it cannot yet goes under `## Decisions`.

## Decisions

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push, `gh run list` green; before/after screenshots in `.e2e/play/`.
