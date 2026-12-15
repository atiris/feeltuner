# 11 Sandbox and optional tones

Depends on: 10b-support-ai.md
Read: `.specify/emotion-model.md` (Blends), `.specify/product.md` (Core experiences 7, 12).

## Goal
A playground to mix feelings freely and learn what blends mean; optional tones that
give each feeling a sound.

### Step 1 - Sandbox and Web Audio tones
- [x] Sandbox view: a tray of concept drops (filter by family, level per mode); drag
      drops into the pool; two or three touching drops merge into a blend with its
      meaning card (curated, otherwise "both at once" with each feeling's gloss);
      shake (devicemotion) or a "clear" swipe drains the pool. Nothing is saved
      unless "log this" is tapped (opens the Tune save sheet).
- [x] `src/app/sound.ts`: Web Audio, off by default (setting): a soft tone per
      family (calm = warm major fifth, approach = rising bright arpeggio, loss = minor
      third falling, threat/obstacle = gentle tension that resolves, mixed = suspended)
      with pitch and brightness from intensity; a short resolving cadence on save; no
      audio files; master volume and mute when the tab is hidden.
- [x] e2e: merge two drops in the sandbox and see the blend card.
- [x] Owner's start script `D:\personalspace\FeelTuner\start-feeltuner.bat`, outside
      the repository (never committed): goes to the `feeltuner` folder next to it,
      runs `npm install` when `node_modules` is missing, starts `npm run dev` with the
      browser opened on the app (`vite --open`), and leaves the window open on an
      error. Run it once from the PowerShell tool to see the app come up.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: merge three
blends; screenshots judged by a Sonnet subagent.

## Done - 2026-12-16

Shipped: sandbox view (tray with family filter, tap or drag into the pool, up to three drops blend into one pool with a meaning card, curated or both at once with glosses; shake or a fast sideways swipe or Clear drains it; Log this opens a save sheet, only then an entry is written); Web Audio tones in src/app/sound.ts (off by default, Settings toggle and volume, silent in a hidden tab; family tones, a tone on choosing a feeling in Tune, a cadence on save); owner start script outside the repo.

Decisions: a blend is one pool with its own feeling list (not Field.join), so it keeps its identity; rejection borrows the loss tone, social the suspended one, connection the calm one; a blend is logged at default intensity. The Playwright MCP was not used: a headless Chrome script at 390x844 merged three drops and the screenshot was read directly.

Left for plan 17: tests of the swipe and shake gestures, the sound setting UI, a Slovak sandbox e2e.
