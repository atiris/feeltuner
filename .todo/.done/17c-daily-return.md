# 17c Daily return - rewards that make people come back

Depends on: 17b-play-and-ease.md
Read: `.specify/product.md` (Product principles: coming back is rewarded),
`.specify/liquid-interaction.md`, `.specify/competitors.md`.

## Goal
People open the app daily because it is a small pleasure, not a duty. All rewards
are local, visible and lasting; missing days costs nothing.

### Step 1 - Design and build the rewards [opus]
- [x] Decide the set (write it into `.specify/product.md` as WHAT/WHY) from these,
      keep 3-4 that fit together: dew drop collection (each day with a log adds a
      unique drop tinted by that day's feelings, a shelf to play with); city lights
      (a new light, tree or window in the current district per logged day);
      discovered blends (a collectible card the first time a blend is reached);
      weekly story (a short liquid replay of the week every Sunday); kids: a sticker
      or a new face expression in the jar per day. No streak counter, no loss.
      Done: dew drop, city light, discovered blend, kids' sticker (the day's drop
      read as a face). Weekly story left out: a replay is a feature, not a daily
      reward. The city light and the sticker reuse the day reward, so one logged day
      = one reward shown three ways.
- [x] Domain (pure, `src/domain/rewards.ts`): rewards derived from entries and dates
      (recomputed, so import and edits stay consistent); unit tests incl. gaps,
      time zones and imported history.
      Decisions: `rewards(entries)` takes one profile's entries (the caller filters);
      days are local calendar days (`dayKey`), so a time-zone change moves a log to
      the day it was on the clock there; the tint is concept ids with summed
      intensity (the UI mixes colors, the domain stays free of `gfx`); the light's
      district is `currentDistrict` at the day's end; `earned(before, after)` gives
      the moment after a save (a new day, new blends; nothing for a second log).
- [x] UI: a reward appears with a short liquid moment right after saving (skippable,
      never blocks), a collection view reachable from the menu, guest gets a demo
      collection; texts EN + SK written natively, kind and never guilt-tripping.
      Found (for the UI session): five views save (`saveEntry` in `src/data/entries.ts`
      from QuickLog, Tune, BodyNow, KidLog, Sandbox), so the moment hangs on one
      shared hook after a save that compares `rewards()` before and after with
      `earned()`, not on each view; the dock's `ITEMS` (`Dock.svelte`) and
      `routes.ts` take the collection route; the kids' sticker belongs in `Jar.svelte`;
      the city light needs a window layer in `City.svelte` (can follow the shelf).
      Done: `saveRewarded` (`reward-state.svelte.ts`) replaces `saveEntry` in the five
      views and raises `RewardMoment` (a pill that swells from the top, 3.6 s, tap or
      Esc ends it, static under reduced motion); route `collection` is the 8th dock bud
      (`MENU_REACH` 200 -> 224 so eight buds keep their spacing); the view holds the
      shelf (seeded drop shapes via `DropDot` `seed`, kids see face stickers), blend
      cards (adults) and lights per district; the guest's demo week is its demo
      collection (no blend in it). The jar shows the week's stickers. The window
      layer inside `City.svelte` is left for the backlog: the lights show in the
      collection, linking to the city.
- [x] Optional gentle reminder: off by default, one local notification at a chosen
      time (relay push only if enabled), text invites, never scolds.
      Done: per profile (`reminder:<id>` setting, wiped with the profile, not in the
      backup), only on a day without a log, generic text without a name (shared
      device). The web has no scheduled local notification, so a page timer shows it
      while the app is open in the background (skipped when the app is in front) and an
      installed app registers Periodic Background Sync, whose service worker runs the
      same `claimDue` (marks the day shown, so both never fire). Hidden in kids mode.
      Relay push left out: the server would need a schedule (private repo).
- [x] e2e: three logged days with a gap give three rewards and the gap costs nothing.
      Done: `e2e/rewards.spec.ts` (fixed clock per day, plus the reminder switch).
      Found: the reward moment's `role="status"` region made `getByRole('status')`
      ambiguous in six specs; it stays an `aria-live` region without the role.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; Playwright MCP at
390x844 (adult and kid): reward moment, collection, reduced motion; push,
`gh run list` green.

## Done - 2026-12-16
Shipped: the reward set in `.specify/product.md` (dew drop, city light, discovered
blend, kids' sticker), pure `src/domain/rewards.ts` with tests, the reward moment after
every save, the collection route with the guest's demo collection, the jar's week of
stickers, and the gentle reminder (per profile, off by default, only on a day without a
log; page timer plus Periodic Background Sync in an installed app; hidden for child
profiles only, so an adult on the simple level keeps it). Finish fixes: the reward
container's `.spot` class collided with the city's `.spot` (renamed `reward-spot`), the
dock spec counts eight buds. Verified: check, unit tests, full e2e (`drop.spec` desktop
failed once under load, passes alone - the known backlog flake), Playwright MCP at
390x844 on a Slovak kids-level profile (sticker moment, static under reduced motion,
Esc ends it, collection grows), the reminder switch and time, `claimDue` against real
IndexedDB (silent on a logged day and before the time, once, never twice), and the
production service worker showing a notification.
Left out (backlog): the city window layer for the lights; a reminder pushed by the relay.
Skipped tests for plan 17: unit tests of `src/data/reminder.ts` and the page timer.
