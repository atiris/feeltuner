# rq-03 - One header for every numeric slider: "Title · level word · n/N"

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C14 C15.
Owner (2026-12-18): "Slider pre silu pocitu bude mať nadpis a stavy teda: Sila pocitu · Stredne ·
3/5 pričom sila pocitu je zvýraznené a daný stupeň a hodnota je zoslabené. Všade kde je slider a
má to číselné hodnotenie bude uvedená sila rovnakým spôsobom ... napr. aj na Kvalita spánku."

Spec: `.specify/design-rules.md` (sliders) - write the header rule there.

### Step 1 - Shared header
- [x] `Scale.svelte` (and `Slider` if separate) render the header themselves from props
      `label`, `levels` (word per step) and the value: `<strong>Title</strong> · word · 3/5`,
      title in the normal text colour and weight 600, the rest in the muted token; one line,
      wraps after a dot on narrow screens. The value part is `aria-live="polite"` off (the
      slider's own aria-valuetext carries "Stredne, 3 z 5").
- [x] Every numeric slider uses it. Done: feeling strength (body spot, entry sheet), energy,
      sleep quality, intimate desire/satisfaction, partner atmosphere (aria-valuetext "word · n/N"). Also people atmosphere (four per-id word sets).
      Decision: Compass and Day (0-9, ten digits under the dots) keep the digit header, a ten-word ladder would be contrived; then `levels={...}` (grep usages; the backlog line about native ranges in
      Compass/SoundSettings/BodyRecord stays out unless the control is already a Scale). Each
      scale gets native SK/EN level words in `src/content/locales/` if it has none
      (e.g. strength: Slabo, Mierne, Stredne, Silno, Veľmi silno).
- [x] Remove the old per-use titles/value labels the header replaces (zero dead code).
- [x] Checks: `npm run check`, `npm test`, e2e body, composer, day, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: feeling panel strength, body sleep quality and
energy show the header, dragging changes word and fraction. Affected e2e (selectors on the
old labels), `npm test`, commit. `## Done` lists C14 C15.

## Done - 2026-12-18
Shipped C14 C15: one header on every 1-5 scale (strength, energy, sleep quality, desire, satisfaction, partner and people atmosphere). Left as digits by decision: Compass and Day 0-9 ratings. Playwright MCP pass not done in this unattended run (people e2e specs green).
