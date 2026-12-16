# 50 - Home: Misty centred at the bottom, my city behind him

Spec: `.specify/home-and-records.md` (Home). Removes handedness and corner docking.

Depends on: 49-logo-body-marker.md
Touches: `src/app/dock-math.ts` (+ test), `src/app/Dock.svelte`, `src/app/dock-state.svelte.ts`,
`src/app/MistyIntro.svelte`, `src/app/FirstRun.svelte`, `src/app/Home.svelte`, new
`src/app/HomeCity.svelte`, `src/app/City.svelte` (extract what home reuses),
`src/app/SearchPanel.svelte`, `src/app/composer-math.ts`, settings (handedness row),
`src/domain/profile.ts` (`handedness` field), locales, `e2e/dock.spec.ts`, specs.

### Step 1 - Centre, city, access beads [opus]
- [x] `dockPoint(vw, vh, radius, safe)` = bottom centre; drop `Side`, `homeZone`,
      `sideAfterRelease`; a released drag springs back to the dock point. Remove the
      handedness setting, the profile field (alpha: bump DB version, no migration) and
      every `data-side` style. `composerLayout` keeps working with Misty centred until
      plan 52 replaces it: aim straight up, controls in a row below the arc.
      Done: DB 8 -> 9; `addProfile` lost its `extra` arg (only handedness used it);
      controls row = back/cancel/confirm 64 px apart, `ring` below Misty (clamped to the
      screen); MistyNotice and the "+" bead centred / on his right shoulder.
- [x] First run: Misty gathers in the middle, introduces himself, then glides to the
      bottom centre by himself; the corner step, its glow and its texts go (sk + en).
      Done: hello stays 4.2 s, a tap or Enter on him sends him at once (keyboard path,
      e2e `sendHome`); the nav's middle spacer keeps Misty's width free.
- [x] Menu button top right always.
- `beadPoints()` is already in `dock-math.ts` (+ tests at 360/390/1440): filter nearest
  Misty with 20 px clear room from his edge, search 64 px further left, help mirrored;
  on a narrow screen the left pair slides in rather than off the edge. Use it for the
  beads below.
- [x] `HomeCity.svelte`: the current district scene (reuse City's drawing of one
      district and its lit windows; extract a shared component, no copy), its name and
      one-line meaning, tap opens `#/journal/city`; empty history: quiet city + "nothing
      logged yet" text. Sits behind Misty in the lower two thirds; children's drops,
      talk requests and help calls stay above it. Today's pools/HomeDrops: keep only
      what still fits without crowding; decide by the 390x844 look.
      Done: shared `CityLights.svelte` (City and home); the district is one field pool
      of its family colour (clear faint water when empty) below the label, r <= 150 px.
      New keys `district.*.line`/`kidLine`, `home.city.*`. Home's today pond is gone
      (its pools would merge into the district pool on the shared field); HomeDrops stay.
      A quick log re-keys HomeCity. e2e: field.spec's pond test became the home-city test.
- [x] Beads in Misty's row: search and filter left, help right (44 px glass, 64 px
      apart from Misty's edge). Search/filter open `SearchPanel` in that mode (add a
      `mode` prop); a found feeling opens the composer with it marked. Help opens `#/help`.
      Done: beads live in `Dock.svelte`, only on home with the composer closed, placed
      at `beadPoints(dockPoint(...))` (the rest point, they do not follow a drag).
      `openSearch(mode)` in composer-state opens the composer straight in the panel
      (`composer.search` holds the tab); `focusFirst` focuses an open panel first.
      e2e: dock.spec bead test. `composer-search.spec` fails on mobile already before
      this change (panel over the found drops since step 1) - backlog P2, plan 52.
- [x] Specs: rewrite `product.md` 1. and `liquid-interaction.md` The Drop for the centred
      dock; remove the backlog lines about the menu covering home drops and the composer
      crowding the corner if this fixes them.
      Done: also `ai-support.md` (bubble above him) and Settings without handedness.
      Corner-crowding line removed (no corner; the desktop width cap is plan 52's);
      the menu-cover line stays for plan 57, which names it.
- [x] Check: unit tests of dock-math, `e2e/dock.spec.ts` updated, Playwright MCP at
      390x844 and 1440x900 (home, first run, search from home), screenshots judged by a
      subagent against the spec.
      Done: Playwright MCP did not connect this session; screenshots came from a throwaway
      Playwright test spec (both projects) instead, judged by a sonnet subagent: no
      overlap or clipped text anywhere. Desktop home's left-aligned title and today's
      drops beside the centred city/Misty -> backlog P3 (plans 51/57 rework that top).
      Kept as designed: the district pool sits above Misty in the lower part (his row
      stays free for the beads); bubble tail, label contrast and bead glass look are
      polish for plan 51.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

## Done - 2026-12-16
Misty rests centred at the bottom with no handedness (DB 8 -> 9, profile field and
setting gone); the first run glides him there by himself; menu top right. Home shows the
current district (shared `CityLights.svelte` with the journal City) and search/filter/help
beads in his row (`SearchPanel` modes via `openSearch`). Specs rewritten
(`product.md` 1., `liquid-interaction.md` The Drop, `ai-support.md`). Left out: the
mobile `composer-search.spec` failure (backlog P2, plan 52 moves the composer); desktop
home top-row alignment (backlog P3). Skipped tests for plan 17: composerLayout unit
tests for the centred row, first-run timing (4.2 s hello) e2e, visual snapshots.
