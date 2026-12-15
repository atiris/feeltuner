# 11 Sandbox and optional tones

Depends on: 10b-support-ai.md
Read: `.specify/emotion-model.md` (Blends), `.specify/product.md` (Core experiences 7, 12).

## Goal
A playground to mix feelings freely and learn what blends mean; optional tones that
give each feeling a sound.

### Step 1 - Sandbox and Web Audio tones
- [ ] Sandbox view: a tray of concept drops (filter by family, level per mode); drag
      drops into the pool; two or three touching drops merge into a blend with its
      meaning card (curated, otherwise "both at once" with each feeling's gloss);
      shake (devicemotion) or a "clear" swipe drains the pool. Nothing is saved
      unless "log this" is tapped (opens the Tune save sheet).
- [ ] `src/app/sound.ts`: Web Audio, off by default (setting): a soft tone per
      family (calm = warm major fifth, approach = rising bright arpeggio, loss = minor
      third falling, threat/obstacle = gentle tension that resolves, mixed = suspended)
      with pitch and brightness from intensity; a short resolving cadence on save; no
      audio files; master volume and mute when the tab is hidden.
- [ ] e2e: merge two drops in the sandbox and see the blend card.
- [ ] Owner's start script `D:\personalspace\FeelTuner\start-feeltuner.bat`, outside
      the repository (never committed): goes to the `feeltuner` folder next to it,
      runs `npm install` when `node_modules` is missing, starts `npm run dev` with the
      browser opened on the app (`vite --open`), and leaves the window open on an
      error. Run it once from the PowerShell tool to see the app come up.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: merge three
blends; screenshots judged by a Sonnet subagent.
