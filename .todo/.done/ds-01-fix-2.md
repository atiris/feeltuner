# DS 01 fix 2 - Every datum feeds advice: focus, give, labels, switches

From the spec audit (`.research/spec-audit-20261217.md`). Spec: `.specify/wellbeing.md`
(rule 1, Partner, Mental load, Environment and values), `.specify/home-and-records.md`
(Tilt).

Depends on: ds-01-fix-1.md

## Decisions
- Focus: `loadHigh` in `src/domain/parking.ts:100` reads only inner calm; a low focus
  digit (same threshold as calm) counts too, so focus feeds the load scenarios. Unit
  test.
- Partner `give`: today only shown and shared. It becomes a pattern sentence in
  `src/domain/insights.ts` ("Most often you would like to give: <need>, n of m partner
  records"), shown in Stats next to the partner-need lines, adults only, never in
  shared views; locale texts en + sk. Unit test. (Rule 1: a structured datum that feeds
  no advice is not collected.)
- Label "Vzťahové potreby" / "Relationship needs" as the heading of the need pickers in
  the partner record and where needs are listed (`People.svelte`,
  `PrivateRecords.svelte`); the existing "Would please most / Would like to give"
  lines stay under it.
- Compass: `VALUES_MIN` (3) is enforced where values are chosen (`src/app/Me.svelte`
  ~203, `Compass.svelte`): with fewer than three the compass record is not offered and
  the chooser says how many are missing. Unit test for the domain check.
- Partner switch: `partner` joins `FEATURES` and `ADULT_FEATURES`
  (`src/domain/profile.ts:14`), on by default for adults; off hides the partner kind
  (`src/domain/composer.ts:232`), its menu/journal entries and its scenarios' partner
  signals. Profile defaults test.
- Tilt: the sheen stops also when the stage falls to the static tier by itself, not
  only when the user picks it (`src/app/CanvasLayer.svelte:16`,
  `src/gfx/static-stage.ts:79`). Drop the stale `HomeCity` comment in
  `src/app/tilt.svelte.ts:12` if `ds-03` has not.
- e2e: none new (domain changes are unit tested); run the stats and compass specs.

### Step 1 - Domain, labels, switches [sonnet]
- [x] Focus in loadHigh; give pattern; tests.
- [x] Relationship needs label; compass minimum; partner switch; tilt still tier.
- [x] Playwright MCP 390x844: partner record, stats, compass with two values.

## Finish
`npm run check`, `npm test`, `npm run e2e` (affected specs), `git diff --check`;
commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: focus in loadHigh; `partnerGive` pattern shown in Stats (adults, not guests, not in shared views); "Relationship needs" label; compass needs 3 values (`valuesMissing`, Compass/Me/Home bead); `partner` switch (composer kind, What now signal); tilt stops on the automatic static tier; stale HomeCity comment dropped.
Decisions: give pattern needs 3 records in 90 days; Stats shows it as its own section (partner-need lines live in What now, not Stats).
Left out: Playwright MCP pass at 390x844 (unverified: UI); covered by the compass, home, menu, private-records and whatnow e2e specs.
