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
- [x] Opening: the drop stretches into the drawer (one liquid motion, ~300 ms, opacity
      only with reduced motion) - with the drawer below.
      Done: a Svelte transition grows a clip-path circle out of the drop's centre (300 ms
      cubic-out); reduced motion fades it.
- [x] `MenuDrawer`: frosted glass panel from the right, 86% width on a phone, 360 px on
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
      Done: role=dialog aria-modal, Tab/arrows stay inside, letters N/J/M choose inside it
      (the global N/J/M stay in App). Left out until they exist: Rate the day (plan 53),
      Lock (plan 55: no lock screen yet), the family list (plan 54). Guest mode entry shows
      only with family mode on and an owner PIN; in guest mode the header offers "Leave
      guest mode" (#/me). "What now" opens WhatNow for the latest entry (none: its help
      page). "Privacy and lock" is "Privacy and sharing" (the sharing fold) until plan 55.
      About = `#/settings/about` (added section) with a new "not therapy" line. Switch
      profile shows with more than one profile. Swipe works for touch and pen, not mouse.
- [x] Update `routes.ts` for the settings sections.
      Done: `#/settings/<section>` (`SETTINGS_SECTIONS`: look, language, reminders,
      sound, privacy, data, ai, install, later about; `settingsHref`), router `currentSettingsSection`;
      Settings unfolds the section's fold and scrolls it into view. `privacy` = the
      sharing/relay fold (the profile lock stays with profiles until plan 55).
- [x] `#/me` keeps About me, Edit profile and Fine-tuning; Collection, Settings and Help
      leave it (they are in the menu now) - together with the drawer.
- [x] Specs: rewrite the menu passages in `product.md` 1. and `liquid-interaction.md`;
      add a "Menu" section to `home-and-records.md`; drop the backlog line about the
      open menu covering home drops.
      Done: also the help.how sentence about the menu (en, sk).
- [x] Check: routes test, e2e: open menu, go to Patterns, open again, Settings > Language;
      Playwright MCP 390x844, 360x740, 1440x900 (open, scroll, close by swipe/Escape),
      screenshots judged by a subagent.
      Done: e2e dock.spec rewritten for the drawer; MCP at 390, 360, 1440 (open, scroll,
      Escape, touch swipe closes and refocuses the drop); the screenshot review asked for
      focus on the panel (no ring on the name), a blurred scrim, 16 px drops, a thin
      scrollbar - done.

## Finish
`npm run check`, `npm test`, `npm run e2e` for touched specs, `git diff --check`; move
to `.todo/.done/`.

## Done - 2026-12-16
Shipped: the glass menu drop stretching into a grouped drawer (`MenuDrawer`), settings
sections by route (`#/settings/<section>`, also `about`), `#/me` without Collection,
Settings and Help, specs and help text updated, e2e `dock.spec` for the drawer.
Left out until their plans: Rate the day (53), the family list (54), Lock (55).
Skipped tests (for plan 17): kid-mode item list, guest header, What now from the menu,
the touch swipe (checked by hand only).
