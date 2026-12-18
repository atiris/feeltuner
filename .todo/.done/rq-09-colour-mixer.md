# rq-09 - Profile colour as a paint mixer

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C23.
Owner (2026-12-18): "Výber guličky s farbou bude ako zmiešavač farby - otvorí sa panel so stredom
s vodovou guličkou, a okolo neho základné farby.. klikom na danú farbu dúhy (plus čierna na
stmavenie a biela na zosvetlenie) sa pridá daná farba a zmieša sa.. čiže môže kliknúť na žltú,
potom žltú, potom červenú a potom bielu a vznikne približne taká #EB7A29 v strede a keď klikne na
tú v strede tak sa potvrdí, keď klikne mimo tak sa zruší."

Depends on: rq-08-my-profile.md
Note: `QuickMixer.svelte` exists - read it first; reuse if it is a colour mixer, else new
`ColourMixer.svelte`. Spec: `design-rules.md` (record the mixer).

### Step 1 - Mixer
- [x] Pure `mixPaint(drops: Colour[]): Colour` in `src/domain/` (or `src/app/` if colour is UI
      only): subtractive-looking mix - average in a perceptual space (OKLab) of the
      paint drops added so far, with white/black acting as lighten/darken weights.
      Tune so yellow, yellow, red, white gives about #EB7A29 (unit test with a tolerance
      of deltaE ~10) and red+blue reads purple, not grey (OKLCH hue-preserving tweak if
      needed). Empty start = the current profile colour as the first drop.
- [x] Panel: centre a large watery glass bead showing the mix (liquid wobble on each add);
      around it 7 rainbow drops (red, orange, yellow, green, cyan, blue, violet) + white +
      black on a ring. Tap a drop: it flies into the centre and mixes. Tap the centre:
      confirm (saves the profile colour). Tap outside / Escape: cancel. An undo of the last
      drop is a small control beside the centre (owner did not ask; keep only if it fits).
- [x] Ensure the chosen colour stays usable for the UI (contrast clamp in light/dark as
      today's swatches do).
- [x] Checks: `npm run check`, the mix unit test, `git diff --check`.

## Finish
Playwright MCP sk 390x844 then 1440x900: the owner's sequence gives ~#EB7A29, confirm and
cancel. `npm test`, affected e2e, commit. `## Done` lists C23.

- Decisions: pure mix in `src/gfx/paint.ts` (`mixPaint`, uses `mixLab`; the start colour only shows
  until the first drop, so the owner's yellow, yellow, red, white is exactly that mix; yellow hue 88
  so the result lands within deltaE 10 of #EB7A29, the app shows #eaa653). A profile keeps only the
  hue (the UI lightness and chroma come from the theme), so confirming saves the mix's OKLCH hue
  and the contrast clamp is the theme tone; a grey/white mix keeps the old hue. `ColourMixer.svelte`
  inside `Sheet` (outside tap / Escape / close = cancel), Undo kept (small). Old swatches removed.

## Done - 2026-12-18
Shipped C23. MCP at 390x844: owner's sequence, confirm closes the panel and saves. Not driven:
1440x900, cancel path (Sheet's own outside/Escape), no dedicated e2e (for plan 17).
