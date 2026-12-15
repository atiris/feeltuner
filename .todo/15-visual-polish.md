# 15 Visual and motion polish

Depends on: 14-data-sync-settings.md, 13c-life-areas.md, 14b-relay-server.md
Read: `.specify/liquid-interaction.md`, `.specify/product.md` (Product principles).

## Goal
Lift the whole app from "works" to "a joy to touch", superb on a phone, good on
desktop, still pleasant on weak devices.

### Step 1 - Audit and fix the mobile experience [opus]
- [ ] Playwright MCP walk of every view at 390x844 and 360x740 (EN and SK), screenshots
      to `.e2e/polish/`; a Sonnet subagent rates each against the spec (liquid feel,
      hierarchy, thumb reach, text fit in SK, contrast, motion timing) and lists the
      top issues; fix them in order of impact.
- [ ] Motion system: one set of spring presets and durations used everywhere; no
      layout jumps; 60 fps target, measured with the in-app counter.
- [ ] Kids drop face: eyes and mouth must read clearly on every mood tint (owner
      found them nearly invisible); dark outline or inner shade, contrast >= 3:1 to
      the drop body at all tints and tiers, checked on screenshots at 390x844.
- [ ] Owner's images: wire in any files that exist under `public/` per
      `assets/prompts.md`; keep placeholders otherwise.

### Step 2 - Desktop and weak devices
- [ ] Desktop 1440x900: centered phone-like column for flows, the field and city use
      the full width, cursor reactions, keyboard shortcuts (T tune, Q quick log, J
      journal, C city, Esc close).
- [ ] 4x CPU throttle and `static` tier walk: every feature usable, no jank > 100 ms
      on input; Lighthouse performance and accessibility >= 90 on mobile preset;
      bundle budget: initial JS <= 150 kB gzip.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`; final screenshot set of
all views for the owner in `.e2e/polish/final/`.
