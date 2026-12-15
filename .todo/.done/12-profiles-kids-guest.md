# 12 Profiles, kids mode and guest mode

Depends on: 11-sandbox-sound.md
Read: `.specify/privacy-sharing.md` (Profiles on one device), `.specify/product.md`
(Core experiences 8, 9).

## Goal
Several people on one device: me, my children (with a fast way to log their
feeling), and a locked guest mode for showing the app to anyone.

### Step 1 - Profiles, PIN, kids, guest
- [x] `src/data/profiles.ts`: profiles (id, name, kind, color, level, pinHash with
      salt via PBKDF2, handedness, language), DB upgrade; every repository call scoped
      to the active profile; tests that no query leaks across profiles.
      Done: DB v3 migration makes the owner profile `default` (moves latestMood, kids,
      handedness, language into it; mood key is `latestMood:<profileId>`); `domain/profile.ts`,
      `data/profiles.ts` (PIN check with lockout state in settings, guest start/end, wipe),
      `app/session.svelte.ts` (`activeId()`), `app/profile-state.svelte.ts` (init, switch,
      add/remove, PIN, guest, chooseSide/Kids/Language writing into the active profile);
      all views read `activeId()`; hand/language/kids now live in the profile.
      Decision: switching TO a PIN profile asks its PIN; reload keeps the active profile
      without a PIN prompt.
- [x] Profile switcher in settings and on a long-press of the city "me" drop; PIN pad
      made of small droplets; lockout delay after 5 wrong tries.
      Done: `PinPad.svelte` (sheet, droplet keys, `confirm` mode, lockout countdown).
      Open: `ProfileSwitcher.svelte` (state `switcher.open` in profile-state, rendered in
      App.svelte, hidden in guest), `Profiles.svelte` settings section (list, add
      adult/child, PIN set/clear via PinPad, remove with confirm), long-press on
      `.me` in City.svelte, locale keys `profiles.*`, `guest.*`, `jar.*`
      (`pin.*`, `kidlog.*`, `entry.loggedBy` exist).
- [x] Kids mode: core level only, kid texts, 2-3 picture questions, drop with face,
      bigger targets, no stats beyond a simple "feelings this week" jar of colored
      drops, no notes keyboard by default (optional parent note).
- [x] "Log for <child>" from the owner profile: pick the child, then a kid-mode quick
      log of 6-8 faces; saved into the child profile, attributed as logged by parent.
      Done: `KidLog.svelte` + `FaceDrop.svelte` (8 core faces, `Entry.loggedBy`).
      Open: a "Log for <name>" button per child in `Profiles.svelte` opening it; show
      `entry.loggedBy` in `EntrySheet.svelte`.
- [x] Guest mode: start from settings (requires owner PIN to be set), seeds a demo
      profile with fictional entries, hides profile switcher, export and data
      settings; exit requires the owner PIN and wipes all guest data; reload during
      guest mode stays in guest mode.
- [x] e2e: child quick log from owner, guest cannot reach the owner journal, guest
      exit wipes data.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: walk through kid
mode and guest mode; screenshots judged by a Sonnet subagent for kid friendliness.

## Done - 2026-12-16
Shipped: profile switcher sheet (settings button, long-press on the city "me" drop), `Profiles.svelte`
settings section (add adult/child, PIN set/change/remove with current-PIN check, remove with confirm,
"Log for <child>"), guest start/exit (banner, AI settings and people management hidden, exit with owner PIN
wipes), kid mode (face grid and a weekly jar in quick log, note/tag hidden behind a parent-note button),
`loggedBy` shown in `EntrySheet`, views rebuilt on profile switch (`{#key}`), e2e `profiles.spec.ts`.
Decisions: a kid-mode session shows no people management; the long-press hit-test is a window listener
(the drop itself stays non-interactive so it never blocks district taps). Switcher not offered in guest.
Left out for plan 17: long-press e2e, kid-mode screenshot review by a subagent (one screenshot judged
by hand: large faces, jar visible), export/data settings are hidden by default as they do not exist yet.
