# 57 - Menu: a glass drop that opens a full, grouped menu

Owner 2026-12-16: the menu looks poor (three buds) and has too few items; it should be a
nice drop and be ordered like menus of similar apps (journal / mood trackers), with the
items people expect there. Spec: `.specify/home-and-records.md` (Menu, added here).

Depends on: 50-home-centred.md
Touches: `src/app/Dock.svelte` (menu part moves out), new `src/app/MenuDrop.svelte`,
new `src/app/MenuDrawer.svelte`, `src/app/dock-math.ts` (`menuLayout` removed),
`src/app/Me.svelte`, `src/app/routes.ts` (+ test), `src/app/App.svelte` (shortcuts),
locales, `e2e/` menu spec, `.specify/product.md` 1., `.specify/liquid-interaction.md`.

### Step 1 - Drop button and drawer [opus]
- [x] `MenuDrop`: a 44 px refractive glass droplet top right (same look as Misty's
      highlight and rim, CSS/SVG on the static tier), three soft lines inside it; it
      wobbles on press.
      Done: CSS only on every tier (backdrop blur + rim gradients + highlight), a
      squash keyframe on pointerdown; for now it still opens the old cascade in Dock.
- [ ] Opening: the drop stretches into the drawer (one liquid motion, ~300 ms, opacity
      only with reduced motion) - with the drawer below.
- [ ] `MenuDrawer`: frosted glass panel from the right, 86% width on a phone, 360 px on
      desktop, full height, scrolls, closes on the scrim, Escape, a swipe right, or a
      chosen item; focus trapped, focus returns to the drop. Groups, in this order:
      1. Profile header: avatar drop in the profile's mood colour, name, "Switch
         profile", "Lock" (only with a PIN), guest mode entry.
      2. Record: New entry (opens the composer), Rate the day (the day type).
      3. My overview: Journal, Patterns, My city, Collection.
      4. Close people: People (pairing, partner, talk requests with a count badge),
         Family and people around (the people list of plan 54, hidden until it exists).
      5. Help me: Find a feeling (search panel), What now, Sandbox.
      6. Settings: Look and motion, Language, Reminders, Sound, Privacy and lock,
         Data and backup, Local AI, Install the app. Each opens its section of
         `#/settings` directly (anchor or sub-route `#/settings/<section>`).
      7. Help and about: Help, About FeelTuner (version, licenses, "not therapy" line).
      Items: a small drop icon tinted per group + label + keyboard letter on a fine
      pointer; features turned off in Fine-tuning hide their items. Kid mode: Profile,
      New entry, Journal, My city, Collection, Help only.
- [x] Update `routes.ts` for the settings sections.
      Done: `#/settings/<section>` (`SETTINGS_SECTIONS`: look, language, reminders,
      sound, privacy, data, ai, install; `settingsHref`), router `currentSettingsSection`;
      Settings unfolds the section's fold and scrolls it into view. `privacy` = the
      sharing/relay fold (the profile lock stays with profiles until plan 55).
- [ ] `#/me` keeps About me, Edit profile and Fine-tuning; Collection, Settings and Help
      leave it (they are in the menu now) - together with the drawer.
- [ ] Specs: rewrite the menu passages in `product.md` 1. and `liquid-interaction.md`;
      add a "Menu" section to `home-and-records.md`; drop the backlog line about the
      open menu covering home drops.
- [ ] Check: routes test, e2e: open menu, go to Patterns, open again, Settings > Language;
      Playwright MCP 390x844, 360x740, 1440x900 (open, scroll, close by swipe/Escape),
      screenshots judged by a subagent.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.
