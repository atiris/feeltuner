# th-05 - Themes: the surfaces the tokens did not fix, in all four themes

Owner (verbatim): "Fixni kontrast textov (môže byť na tieto drobnosti jeden/viac plánov)";
"vidím aj na veľa miestach nečitateľné písmo - buď je treba zmeniť background, alebo písmo";
#49 "text Vzhľad a ovládanie je takmer nečitateľné - má príšerný kontrast"; #62 "Pomoc -
input na hľadať v pomocníkovi je príliš nečitateľný"; 2026-12-18: "spravme teda aj svetlú /
tmavú tému a špeciálny kontrastný režim (teda 4 témy)". Keep: "tlačidlá dole aj základné
emócie sú ok", "#37 nemeň".

Input: `.research/requirements-check/contrast.md`, sections `## Themes - th-02` and `th-04`
(open fails per theme); if missing, run `crawl.mjs --theme --contrast` first. Spec:
`.specify/themes.md` (targets), `.specify/design-rules.md` (Tokens: Contrast, Card, Sheet).

Depends on: th-04-dark-and-high.md

Touches: `src/app/*.svelte` with open fails (settings folds, `Help`, composer panels, home
labels, first run, collection, people, body, articles), `src/app/theme.css`,
`src/app/ScrollThumb.svelte` (colours only)

### Step 1 - Texts on the open liquid and the remaining fails
- [ ] Decisions: no veil over the canvas (it would dull the liquid and the approved drops).
      A block of text on the liquid goes onto the one card (`.glass-card`) or the sheet
      glass: composer feeling panels, collection hints, `#/people` empty line, body count,
      Misty's bubble row if failing. A single label that must stay on the liquid (home drop
      names, first-run "Skip", the page header line) gets one shared role token
      `--text-halo` per theme (a soft `text-shadow` in the opposite of the text: light halo
      under dark text, dark under light) sized until it passes; the drop and the label's
      position do not change. Header line: `--fs-title` 24 px so the large-text target
      applies. No hint below 13 px; 12 px only for `--fs-label` captions.
- [ ] #49: every text in `#/settings` (headings, hints, labels, the danger group) passes in
      all four themes. #62: `#/help` search pill text and placeholder pass. Disabled
      controls at opacity 0.6 reach 3:1.
- [ ] The scroll thumb (ow-02b) reaches 3:1 against the liquid in every theme.
- [ ] Re-run `crawl.mjs` in all four themes at 390 and 1440 until 0 fails outside the exempt
      disabled controls; append `## Themes - th-05` (counts per theme). If more than ~15
      files remain after this session, stop at a coherent point and queue
      `th-05b-contrast-rest.md` right after this plan with the list.
- [ ] Checks: `npm run check`, `git diff --check`, affected e2e.

## Finish
`npm test`, `npm run e2e`, normal commit. Playwright MCP at 390x844, then 1440x900, in each
of the four themes: settings (all folds open), help with the search typed and empty, home,
first run, composer with a feeling panel open, collection, people, body, articles, and
`#/journal` scrolled (the thumb between header and footer). Screenshots to
`.playwright-mcp/th-05/<theme>/`; a sonnet subagent lists any text it finds hard to read and
says whether the dock beads and emotion drops look as approved. Done only when it finds none
and the crawl shows 0 fails. `## Done` lists any owner sentence above left out, with the
reason (or "none").
