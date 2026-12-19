Depends on: refine-2-input-confirm.md

# Refine 4 - welcome start step, restore in place, living drops

WHAT: "Ako chceš začať?" becomes a choice with its content under the cards (new: the
name; restore: login + password and the file link), the own relay address is hidden
everywhere, and the two card drops animate. WHY: owner 2026-12-19;
`.specify/design-rules.md` "Welcome wizard" (Start step, Own relay address),
`.specify/privacy-sharing.md` (Relay server). Affected: `src/app/FirstRun.svelte`,
`src/app/RelaySettings.svelte`, `src/app/FaceDrop.svelte`, `src/app/DropDot.svelte` (or
a new welcome-only drop), locales, `e2e/firstrun.spec.ts`, `e2e/relay.spec.ts`. No DB
change; the relay contract as it is.

## Decisions

- STEPS become `home, start, vocab, ai`; `start` holds a `choice` state ('new' default,
  'restore'), the cards are `aria-pressed` choice cards (like `WhoStep`).
- New: the hint line (key `firstrun.start.new.main`, SK text exactly as in the spec,
  EN natively), then `ConfirmField` "Ako ťa mám volať?" (`firstrun.who.name`); confirm
  goes to `vocab`. Misty's `firstrun.say.name` line shows on `start` while 'new' is picked.
  Keys `firstrun.name.title`/`firstrun.name.hint` go if unused.
- Restore: `RelaySettings restore fresh` rendered compact under the cards - the login
  field, then the password `ConfirmField` (one form, Enter submits); its title and the
  "own server" row are not shown. Then the line `firstrun.restore.fileLine` with the
  words "záložného súboru" as a quiet text link (a `<label>` over the hidden file input,
  as now); with `canRestore` a second line links own storage. The `restoring` menu level
  goes; 'storage' and 'file' views stay as now (Back returns to the start step).
- Own server: one exported constant in `RelaySettings.svelte` (or `relay-state`)
  `// Not allowed yet (owner, 2026-12-19): another relay address stays hidden.`
  `const OWN_RELAY_ALLOWED = false;` gating the restore switch and the Settings address
  field; the default relay URL is used. Keep the code; e2e that typed an address use the
  test relay through the existing default/env path - check how `e2e/relay.spec.ts`
  points at its relay and keep that working without the field (e.g. a dev-only query or
  env default), never by showing the field.
- Animations (CSS/SVG, no WebGL): FaceDrop gets a `morph` prop - every ~5 s the eyes
  and mouth flow into a plus (stroke paths interpolated or cross-faded with a
  blur/scale "melt", ~0.6 s), hold ~1.2 s, flow back. The restore drop: a slow clockwise
  rotation (~14 s/turn) of a two-colour fill whose edge is an irregular wave (an SVG
  clip path or a conic/radial mask with a moving offset) that drifts so the share of
  yellow and blue alternates; blue moves to a clearer blue (hue ~250, not the teal
  `calm` family colour - use a fixed welcome colour, not a feeling hue). Remove the bob
  (`wobble`) only for this drop. Both off with `prefers-reduced-motion` and the still
  tier (`liquid-interaction.md`).

### Step 1 - Start step, restore in place, own server hidden
- [x] Start step choice, name and restore content; locales en/sk (RelaySettings `compact` prop hides title and hint; file/storage lines are `{link}` locale templates)
- [x] `OWN_RELAY_ALLOWED` in `src/sync/crypto.ts` gates the restore row and the Settings address field; decision: false unless the e2e build sets `VITE_OWN_RELAY=1` (playwright config), so the specs keep typing their test relay; Settings uses the default URL when hidden
- [x] Update `e2e/firstrun.spec.ts` (new path names on the start step; restore shows
  name/password and the file link); `npx vitest run src/app`, `npm run check`

### Step 2 - Living drops [opus]
- [x] Face to plus morph (FaceDrop `morph`: a goo filter - blur plus alpha threshold - over
  face and plus; the face shrinks to the centre while the plus grows, both opaque at the
  same moment so they fuse; 7.4 s cycle; SVG `transform-origin: 0 0` in view-box is the
  centre, 50% lands at the corner); rotating restore drop in a new welcome-only
  `RestoreDrop.svelte` (an oversized SVG turning 14 s/turn under a fixed gloss, a
  periodic three-harmonic wave that slides 11 s and drifts 9 s; blue `oklch(0.7 0.14 250)`)
- [x] Reduced motion and still tier stop both (`gfx.tier === 'static'` plus the media query)
- [x] Playwright MCP 390x844 then 1440x900; frames judged by a subagent (melt centred, wave
  smooth, rotation measured clockwise). Fixed on the way: the selected choice card's hint was
  dark on dark (`.sub` inherits the pressed colour, as in WhoStep). Dev note: a long-running
  dev server can serve two i18n module copies after HMR, and a running `vite preview` keeps
  its file list from start - judge the UI on a fresh preview after each build
- [x] `npm run check`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

## Done - 2026-12-19

Shipped: the start step as a choice (new: hint and name with the confirm bead; restore:
relay login and password in place, file and own-storage lines as text links), the own
relay address hidden behind `OWN_RELAY_ALLOWED` (e2e builds set `VITE_OWN_RELAY=1`), the
face-to-plus melt on the new-profile drop and the turning, drifting two-colour restore
drop (both still with reduced motion and on the still tier), readable hints on the
selected choice card. `e2e/relay.spec.ts` now opens registration in its temp relay DB,
since the relay ships with registration by approval.

Verification: `npm test` 818/818; `npm run e2e` 180 passed + relay fixed (14/14); themes
failed once under full load and passed on rerun; `smoke.spec.ts:6` offline fails on mobile,
the known backlog item (P2, details added there).

Skipped tests (for plan 17): no unit test for the drop animations (CSS only, checked in the
browser frame by frame); no e2e for the morph or the restore drop.
