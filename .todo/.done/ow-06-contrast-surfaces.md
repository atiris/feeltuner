# ow-06 - Readable text: the surfaces the tokens did not fix

Owner (verbatim): "Fixni kontrast textov (môže byť na tieto drobnosti jeden/viac plánov)";
"vidím aj na veľa miestach nečitateľné písmo - buď je treba zmeniť background, alebo písmo";
#49 "text Vzhľad a ovládanie je takmer nečitateľné - má príšerný kontrast"; #62 "Pomoc -
input na hľadať v pomocníkovi je príliš nečitateľný". Keep: "tlačidlá dole aj základné
emócie sú ok", "#37 nemeň".

Input: `.research/requirements-check/contrast.md`, section `## After ow-05` (remaining fails);
if missing, run its `crawl.mjs` first. Spec: `.specify/design-rules.md` (Tokens: Contrast).

Depends on: ow-05-contrast-tokens.md

Touches: `src/app/*.svelte` with remaining fails (settings folds, `Help`, composer panels,
home labels, first run, collection, people, body, articles), `src/app/theme.css`

### Step 1 - Text on the open liquid and the remaining fails (contrast.md cause 3, 4, 6)
- [ ] Decisions: no global dark veil over the canvas (it would dim the sunny liquid and the
      approved drops). A block of text on the liquid goes onto the one card
      (`.glass-card`) or the sheet glass: composer feeling panels, collection hints,
      `#/people` empty line, body count, Misty's bubble row if failing. A single label
      that must stay on the liquid (home drop names, first-run "Skip", the page header
      line) gets one shared soft dark halo token (`--text-halo`, a `text-shadow` of
      `rgb(18 10 38 / 0.6)` blur 8-12 px) sized until it measures AA; the drop and the
      label's position do not change. Header line: `--fs-title` 24 px so 3:1 applies.
      No hint below 13 px; 12 px only for `--fs-label` captions, which must reach 4.5.
- [ ] #49: every text in `#/settings` (headings, hints, labels, the danger group) >= 4.5.
      #62: `#/help` search pill text and placeholder >= 4.5 (placeholder in `--text-dim`).
- [ ] Re-run `crawl.mjs` at 390 and 1440; repeat until no `--text`/`--text-dim` text fails
      outside the exempt disabled controls; append `## After ow-06` (counts) to
      `contrast.md`. If more than ~15 files remain after this session, stop at a coherent
      point and queue `ow-06b-contrast-rest.md` right after this plan with the list.
- [ ] Checks: `npm run check`, `git diff --check`, affected e2e.

### Step 2 - Verify against the owner's words
- [ ] Playwright MCP (skill `machine-rules`), 390x844 then 1440x900: settings (all folds
      open), help + search typed and empty, home, first run, composer with a feeling
      panel open, collection, people, body, articles. Screenshots to
      `.playwright-mcp/ow-06/`; a sonnet subagent reads them and lists any text it finds
      hard to read. Done only when it finds none and the crawl shows 0 fails.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (or "none").

## Dropped - 2026-12-18

Superseded by the owner's theme decision (`.specify/themes.md`): "tiež si neviem celkom
predstaviť to tmavšie pozadie.. spravme teda aj svetlú / tmavú tému". The dark-glass fix is
replaced by `th-01`..`th-05` (light default, dark, high contrast).
