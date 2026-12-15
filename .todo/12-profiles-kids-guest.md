# 12 Profiles, kids mode and guest mode

Depends on: 11-sandbox-sound.md
Read: `.specify/privacy-sharing.md` (Profiles on one device), `.specify/product.md`
(Core experiences 8, 9).

## Goal
Several people on one device: me, my children (with a fast way to log their
feeling), and a locked guest mode for showing the app to anyone.

### Step 1 - Profiles, PIN, kids, guest
- [ ] `src/data/profiles.ts`: profiles (id, name, kind, color, level, pinHash with
      salt via PBKDF2, handedness, language), DB upgrade; every repository call scoped
      to the active profile; tests that no query leaks across profiles.
- [ ] Profile switcher in settings and on a long-press of the city "me" drop; PIN pad
      made of small droplets; lockout delay after 5 wrong tries.
- [ ] Kids mode: core level only, kid texts, 2-3 picture questions, drop with face,
      bigger targets, no stats beyond a simple "feelings this week" jar of colored
      drops, no notes keyboard by default (optional parent note).
- [ ] "Log for <child>" from the owner profile: pick the child, then a kid-mode quick
      log of 6-8 faces; saved into the child profile, attributed as logged by parent.
- [ ] Guest mode: start from settings (requires owner PIN to be set), seeds a demo
      profile with fictional entries, hides profile switcher, export and data
      settings; exit requires the owner PIN and wipes all guest data; reload during
      guest mode stays in guest mode.
- [ ] e2e: child quick log from owner, guest cannot reach the owner journal, guest
      exit wipes data.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: walk through kid
mode and guest mode; screenshots judged by a Sonnet subagent for kid friendliness.
