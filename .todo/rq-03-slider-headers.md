# rq-03 - One header for every numeric slider: "Title · level word · n/N"

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C14 C15.
Owner (2026-12-18): "Slider pre silu pocitu bude mať nadpis a stavy teda: Sila pocitu · Stredne ·
3/5 pričom sila pocitu je zvýraznené a daný stupeň a hodnota je zoslabené. Všade kde je slider a
má to číselné hodnotenie bude uvedená sila rovnakým spôsobom ... napr. aj na Kvalita spánku."

Spec: `.specify/design-rules.md` (sliders) - write the header rule there.

### Step 1 - Shared header
- [ ] `Scale.svelte` (and `Slider` if separate) render the header themselves from props
      `label`, `levels` (word per step) and the value: `<strong>Title</strong> · word · 3/5`,
      title in the normal text colour and weight 600, the rest in the muted token; one line,
      wraps after a dot on narrow screens. The value part is `aria-live="polite"` off (the
      slider's own aria-valuetext carries "Stredne, 3 z 5").
- [ ] Every numeric slider uses it: feeling strength, sleep quality, energy, and any other
      Scale/Slider with a numeric scale (grep usages; the backlog line about native ranges in
      Compass/SoundSettings/BodyRecord stays out unless the control is already a Scale). Each
      scale gets native SK/EN level words in `src/content/locales/` if it has none
      (e.g. strength: Slabo, Mierne, Stredne, Silno, Veľmi silno).
- [ ] Remove the old per-use titles/value labels the header replaces (zero dead code).
- [ ] Checks: `npm run check`, related vitest, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: feeling panel strength, body sleep quality and
energy show the header, dragging changes word and fraction. Affected e2e (selectors on the
old labels), `npm test`, commit. `## Done` lists C14 C15.
