# 50 - Home: Misty centred at the bottom, my city behind him

Spec: `.specify/home-and-records.md` (Home). Removes handedness and corner docking.

Depends on: 49-logo-body-marker.md
Touches: `src/app/dock-math.ts` (+ test), `src/app/Dock.svelte`, `src/app/dock-state.svelte.ts`,
`src/app/MistyIntro.svelte`, `src/app/FirstRun.svelte`, `src/app/Home.svelte`, new
`src/app/HomeCity.svelte`, `src/app/City.svelte` (extract what home reuses),
`src/app/SearchPanel.svelte`, `src/app/composer-math.ts`, settings (handedness row),
`src/domain/profile.ts` (`handedness` field), locales, `e2e/dock.spec.ts`, specs.

### Step 1 - Centre, city, access beads [opus]
- [ ] `dockPoint(vw, vh, radius, safe)` = bottom centre; drop `Side`, `homeZone`,
      `sideAfterRelease`; a released drag springs back to the dock point. Remove the
      handedness setting, the profile field (alpha: bump DB version, no migration) and
      every `data-side` style. `composerLayout` keeps working with Misty centred until
      plan 52 replaces it: aim straight up, controls in a row below the arc.
- [ ] First run: Misty gathers in the middle, introduces himself, then glides to the
      bottom centre by himself; the corner step, its glow and its texts go (sk + en).
- [ ] Menu button top right always.
- [ ] `HomeCity.svelte`: the current district scene (reuse City's drawing of one
      district and its lit windows; extract a shared component, no copy), its name and
      one-line meaning, tap opens `#/journal/city`; empty history: quiet city + "nothing
      logged yet" text. Sits behind Misty in the lower two thirds; children's drops,
      talk requests and help calls stay above it. Today's pools/HomeDrops: keep only
      what still fits without crowding; decide by the 390x844 look.
- [ ] Beads in Misty's row: search and filter left, help right (44 px glass, 64 px
      apart from Misty's edge). Search/filter open `SearchPanel` in that mode (add a
      `mode` prop); a found feeling opens the composer with it marked. Help opens `#/help`.
- [ ] Specs: rewrite `product.md` 1. and `liquid-interaction.md` The Drop for the centred
      dock; remove the backlog lines about the menu covering home drops and the composer
      crowding the corner if this fixes them.
- [ ] Check: unit tests of dock-math, `e2e/dock.spec.ts` updated, Playwright MCP at
      390x844 and 1440x900 (home, first run, search from home), screenshots judged by a
      subagent against the spec.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
