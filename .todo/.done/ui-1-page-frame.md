# UI 1 - One page frame: header, dock, compact centred home

Owner request 2026-12-17 (`.todo/.done/intake-ui-20261217.md`, part "Úvodná stránka" and
"Dolné menu"). Every route gets the same frame: one header at the top, the one Dock row at
the bottom, the content scrolls only between them. Why: pages place their own header and
dock today, home is off-centre, the wordmark font is bland.

Spec: `.specify/home-and-records.md` (Home), `.specify/liquid-interaction.md`.

## Decisions
- Header (`App.svelte`, one component `PageHeader.svelte`): left a 44 px bead - on home an
  icon of the site (three ripples as a drop, drawn in the GlassBead style), elsewhere the
  back bead as now; then one line `<context> - <place>` in the new display font, the size
  and place of today's Settings title (`--fs-title`). Context is `FeelTuner`; a route may
  give its own context (the profile chooser of ui-7 gives the profile's name). Places:
  home "Ako sa cítiš?" (en "How do you feel?"; kids keep `home.prompt.kid`), every other
  route its title as today. One i18n key per place, nothing else in the header.
- Display font: `@fontsource-variable/bricolage-grotesque` (OFL, latin-ext for Slovak),
  bundled by Vite, no runtime fetch. Used by the header line only; body text stays.
- Home: drop `home.hint` and the desired line from the top (the desired line moves under
  the drops, small); the prompt is the header, so `Home.svelte` starts with the drops.
  Content and drops centred horizontally on every width (fix the off-centre column).
- Dock (`Dock.svelte`, `dock-math.ts`): the same five (search, filter, Misty, help, menu)
  on every route except `lab`, one positioning code path. Misty's radius 80 % of now
  (`gfx.params.radius` source). Bead spacing grows with the width: today's `BEAD_GAP` at
  390 px, linearly to 1.8x at 900 px and wider (a pure function in `dock-math.ts`, tested).
- Content area: `main` padded so nothing scrolls under the header or the dock row; the
  header stays fixed at the top on every route.

### Step 1 - Frame, font, dock spacing, home [opus] - done
- [x] `PageHeader.svelte` + i18n keys (en, sk), used from `App.svelte` for every route;
      remove the per-view titles it replaces (no duplicate h2).
- [x] Font package, `font-family` token for the header.
- [x] Dock on every route, Misty 80 %, spacing function + `dock-math.test.ts` cases.
- [x] Home compact and centred.
- [x] Update the spec lines above in `.specify/home-and-records.md`.
- [x] Playwright MCP at 390x844 then 1440x900: home, settings, journal, help - header
      identical in place and size, dock identical, home centred; screenshots compared by
      a subagent in text.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/dock.spec.ts e2e/smoke.spec.ts`
(update them to the new header), `git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: `PageHeader.svelte` (fixed clear frosted band, one h1 line `FeelTuner – <place>`
in Bricolage Grotesque, bundled), dock row on every route but the lab (search and filter
from another route go home with their sheet open), Misty radius 50 -> 40, home starts
with the drops in a full-width centred column, desired line small under them,
`home.hint` dropped, spec section "Page frame".

Decisions, several from the owner's live feedback during the run:
- Home bead: a GlassBead with only the wave of the app logo (`public/favicon.svg`, same
  as `ideas/app-logo/feeltuner.svg`), its icon the size of the dock icons - not a drawn
  ripple drop, not the whole logo.
- Header band: no dark tint, only a 10 px blur fading out (owner: "not so dark"); the
  context "FeelTuner" in the text colour, weight 500 (owner: not grey).
- The header line never wraps: `min(--fs-title, 5.8vw)`, an ellipsis as the last resort,
  so the bead and the line sit identically on every route.
- Bead row: one clear room edge to edge between all neighbours, Misty's rim included
  (owner), `BEAD_SPACE` 14 px at 390 px, x1.8 from 900 px, shrinking to fit narrower
  screens; replaces the centre-to-centre `BEAD_GAP`.
- Home drops spread over the full column (it had shrunk to its content width).
- Nothing scrolls under the bead row only by padding (`main` bottom 7.5rem): a band over
  the row would cover Misty, who is drawn on the canvas below the DOM.
- Header and dock identity checked with measured boxes at 390x844 and 1440x900 (home,
  settings, journal, help) and in `e2e/dock.spec.ts`, not by a screenshot subagent.

Verification: `npm run check`, `npm test` (661 passed), smoke e2e passed;
`dock.spec.ts:73` passes every new check, then still fails at its old composer "Filter"
tab line, already listed in `fix-checkpoint-20261217.md`.
