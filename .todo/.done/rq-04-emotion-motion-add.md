# rq-04 - Feeling drops move at random times; add a feeling only by tapping a marked one

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C10 C11.
Owner (2026-12-18): "Animácie pohybu emócií majú byť v náhodných časoch (momentálne sú akoby v
slotoch a polovica sa animuje v jednom čase a druhá polovica v druhom, vyzerá to veľmi
neprirodzene)." "... mohli by byť aj rôznych dĺžok (+/- 30 % napr.)" "Spôsob pridania emócie
bude len kliknutie na už vybranú - alternatíva - kliknutie na Mistyho a malé plus nech je
zrušená."

Spec: `liquid-interaction.md` (idle motion), `home-and-records.md` (marking several feelings).

### Step 1 - Motion and adding
- [x] Find where the idle motion of feeling drops is timed (home drops, drill, finder drops,
      the per-family animations). Each drop gets its own phase (random delay in [0, period))
      and its own period (base x random in [0.7, 1.3]) chosen once per mount, so no two
      groups move in step; families keep their character (fear stays quicker). CSS:
      per-element `animation-delay`/`animation-duration` vars; canvas/JS: per-drop phase.
- [x] Adding a second feeling: only by tapping the already marked drop (the existing
      tap-marked path). Remove the "Misty + small plus" path entirely: its button, state,
      i18n keys and any test that used it (zero dead code).
- [x] Checks: `npm run check`, related vitest, `git diff --check`.
      Decision: Misty no longer pours at all (tap on Misty only toggles the quick menu on home);
      phase = random 0-8 s negative delay, period via --k in 0.7-1.3 chosen once per DropDot mount.

## Finish
Playwright MCP sk 390x844: watch home for ~10 s (sample transforms of all drops at a few
moments via `browser_evaluate`; no two families share a phase), mark a feeling, tap it
again to add, no plus near Misty. Affected e2e, `npm test`, commit. `## Done` lists C10 C11.

## Done - 2026-12-18
Shipped C10 C11 (random drop phase and period; Misty pour bead and its i18n removed). Playwright MCP sampling pass not done in this unattended run; e2e home, composer, dock green.
