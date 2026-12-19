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
- [ ] Face to plus morph; rotating restore drop with a drifting wavy edge
- [ ] Reduced motion and still tier stop both
- [ ] Playwright MCP 390x844 then 1440x900: the whole start step both choices, a
  screenshot pair of each drop (judge the look; a subagent compares frames)
- [ ] `npm run check`, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.
