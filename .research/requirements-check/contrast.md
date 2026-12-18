# Text contrast audit

Read-only audit, 2026-12-18. Dev server http://127.0.0.1:5173/, headless Chromium with the WebGL
backdrop drawn (swiftshader; checked in `.playwright-mcp/contrast/shot-390-firstrun-1.png`).

## Result

- 1105 visible texts measured (390x844 all views and overlays, 1440x900 main pages), 938 fail WCAG AA
  (647 at 390, 291 at 1440). 8 more pass the median but fail in the worst 5 % of their pixels. 65 of the 68
  texts at 12-13 px or below fail.
- Passing: the menu drawer, the PIN pad, the primary (white) pill, the page header line
  on the dark ink part of the liquid (4.1-5.3, borderline).
- Median ratio: `--text` on glass 2.0, `--text` on canvas 2.3, `--text-dim` 1.56 (worst 1.10). Needed 4.5.

## Method

Per view and per scroll step: collected every text node (computed colour, opacity chain, size, weight, box,
skipping occluded or clipped text), made all text transparent, screenshotted 3 times 0.9 s apart (the liquid
moves), sampled the pixels of each text box, composited the text colour (alpha x opacity) over every pixel,
and took the median per frame, worst of the 3 frames. Fail = worst median below 4.5 (3.0 for >=24 px or
>=18.66 px bold). All `details` opened. Entries logged through the composer first. Scripts and raw rows:
`.playwright-mcp/contrast/` (`crawl.mjs`, `lib.mjs`, `rows-390.json`, `rows-1440.json`, `rows-all.json`).

## Root causes, ranked

1. **The backdrop under almost everything is too bright for near-white text (about 900 of 938 fails).**
   `src/gfx/backdrop.ts` paints "a clear, sunny surface": fields at OKLab L 0.66, C 0.13 (amber, orange,
   yellow). Measured background under failing texts: relative luminance median 0.31, up to 0.60 (rgb about
   200,160,85). `--text` is oklch(0.93 0.01 265), luminance about 0.82, so the ceiling is about 2.3:1. Glass
   does not help: `--glass-fill` and `.glass-card` are white at 0.08-0.09, which lightens the liquid further
   (glass rows median 2.0, below canvas rows at 2.3). `.glass-card`, `.btn`, `.chip`, `.seg`, inputs, the
   fold summaries and the settings/me/help/articles/design cards all share this fill, so one token drives
   most of the table.
   Fix: make the glass a dark tinted glass, not white: `--glass-fill: rgb(18 10 38 / 0.5)` and the same
   for `.glass-card` (`rgb(255 255 255 / 0.08)` in theme.css hardcoded), `.seg`, inputs, textarea; keep
   `--glass-line` white 0.34, keep `--glass-strong` (white pill with `--glass-ink`, 15:1). Simulated on the
   measured backgrounds with a 0.5 dark scrim: `--text` median 6.8 (10th percentile 5.4); with 0.6: 8.3 (7.0).
   The `--sheet-fill` (rgb 70 30 12 / 0.34) sheet look is already the right idea but is too light too
   (sheet/dialog rows median 4.1): raise it to about `rgb(30 14 12 / 0.6)`.
2. **`--text-dim` is too dim for any surface (224 of 236 dim texts fail, median 1.56).** oklch(0.8 0.02 265)
   has luminance about 0.50: even on the dark ink it only reaches about 4:1. It is used for every 13 px hint,
   group label, meta line, placeholder, chevron (59 files). Fix together with cause 1: raise it to about
   `oklch(0.88 0.015 265)` (rgb 214,218,230). With the 0.5 scrim it reaches median 5.6 (10th percentile 4.8),
   with 0.6 median 6.9. Dim at the current value would stay at median 4.3 and p10 3.7 even with the scrim:
   not enough alone.
3. **Text sits straight on the liquid with no surface (205 texts, 2.3 median, 1.1-1.7 worst).** Page
   header, home drop names (13 px "Disgust" 2.1-2.7), collection hints, `#/people` "Nobody yet.", body count,
   firstrun "Skip" 2.8 and the Misty bubble row, the composer feeling panels (all 44 composer texts fail on
   the open liquid, the dialog has no panel). Glass in cause 1 does not reach them. Fix: either (a) put each
   such block on the one card (`.glass-card`, design-rules "one card"), or (b) add one fixed dark veil over
   the canvas in `CanvasLayer.svelte`, `rgb(18 10 38 / 0.45)` (or lower `FIELD_L` 0.66 to about 0.45), and
   (b) fixes this whole group with one line
   and also lifts cause 1; the "sunny" identity of the liquid is the cost, so (a) for text and keep the
   bright liquid only for the drops and the empty areas.
4. **Small type amplifies it (13 px dim hints 170 fails, 12 px labels 65 of 68).** Below 4.5:1 nothing
   about size helps; after causes 1-2 the 12-13 px text must still reach 4.5 (they do in the simulation).
   Do not go below 13 px for hints; the 12 px figure captions (`#/design`) and slider end labels are the
   smallest (`--fs-label` 12).
5. **Disabled controls at `opacity: 0.4` (17 texts, 1.2-2.3).** `.btn:disabled`, `.chip:disabled`,
   disabled primary (`glass-ink` on white 0.92 at 0.4 = 2.3). WCAG exempts inactive controls, but the owner
   reads "Find my backups", "Park it", "Save to the journal" as unreadable. Raise to about 0.6 together
   with the new glass (about 3.5-4.5) or keep the label full colour and dim only the fill.
6. **Borderline: page header line (22.6 px, needs 4.5 because it is below 24 px).** 4.1-5.3 on the ink; once
   the veil from cause 3 exists it passes, or make `--fs-title` text 24 px so only 3.0 is needed.

Combined effect (simulation on the measured pixels, all 960 `--text`/`--text-dim` samples outside dialogs):
dark glass/veil 0.5 and `--text-dim` oklch(0.88 0.015 265): 946 pass; unchanged dim: 813 pass; today: 90.

## Worst cases (screenshots in `.playwright-mcp/contrast/`)

1. `worst-1-settings-danger-hint.png` - settings, "Delete everything on this device" group label 1.13 and
   its 13 px hint 1.16 (dim on the glass fold over orange).
2. `worst-2-articles-list.png` - article list teasers 1.14 (dim on glass list) and titles 1.69.
3. `worst-3-people-empty.png` - "Nobody yet." 1.14-1.15 (dim, glass card).
4. `worst-4-collection-hints.png` - collection hints and "Lights in your city" label 1.19-1.21 (dim on canvas).
5. `worst-5-body-note.png` - body page textarea placeholder "Note" 1.19, count "0 of 8" 1.22.

Other kept shots: `shot-390-*.png` (one per view, scroll 0), `shot-390-firstrun-*.png`,
`shot-390-menu.png`, `shot-390-composer-*.png`, `shot-390-entry-sheet.png`, `shot-390-pin.png`.

## Table (failing texts, grouped per view x selector; ratio = worst in the group; `n` = texts in group)

The 1440 background column says "n/a": that run did not record the surface; the same components sit on the
same surfaces as at 390. Not covered: views not reachable without special data (partner records, QR scan,
reward moment) and the Slovak locale.

| view | vp | element (selector, sample text) | n | size | ratio (worst) | needed | background |
|---|---|---|---|---|---|---|---|
| #/ | 390 | `button.btn[data-testid=home-body]` "Body signals" (text) | 1 | 15px | 2.03 | 4.5 | glass button.btn |
| #/ | 390 | `[home-drops] span.name` "Disgust" (text) | 5 | 13px | 2.13 | 4.5 | canvas |
| #/ | 390 | `button.btn` "Undo" (text) | 1 | 15px | 2.51 | 4.5 | glass button.btn |
| #/ | 390 | `span` "Logged: Anger" (text) | 1 | 15px | 2.71 | 4.5 | glass div.toast |
| #/ | 1440 | `button.btn[data-testid=home-body]` "Body signals" (text) | 1 | 15px | 2.49 | 4.5 | n/a (1440 run, same component as 390) |
| #/ | 1440 | `[home-drops] span.name` "Disgust" (text) | 5 | 13px | 2.69 | 4.5 | n/a (1440 run, same component as 390) |
| #/ | 1440 | `button.btn` "Undo" (text) | 1 | 15px | 3.11 | 4.5 | n/a (1440 run, same component as 390) |
| #/ | 1440 | `span` "Logged: Anger" (text) | 1 | 15px | 3.68 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles | 390 | `[article-list] span` "Stay with one topic a little" (text-dim) | 4 | 13px | 1.14 | 4.5 | glass ul.list.glass-card |
| #/articles | 390 | `button.chip` "Loneliness" (text) | 9 | 15px | 1.68 | 4.5 | glass button.chip |
| #/articles | 390 | `[article-list] strong` "How to keep a conversation g" (text) | 4 | 16px | 1.69 | 4.5 | glass ul.list.glass-card |
| #/articles | 390 | `input` "Search articles" (text-dim) | 1 | 15px | 1.90 | 4.5 | glass input. |
| #/articles | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/articles | 390 | `h1` "Articles" (text) | 1 | 22.6px | 4.27 | 4.5 | glass header.frame |
| #/articles | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/articles | 1440 | `[article-list] span` "Stay with one topic a little" (text-dim) | 4 | 13px | 1.22 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles | 1440 | `button.chip` "Friends" (text) | 9 | 15px | 1.89 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles | 1440 | `[article-list] strong` "Reaching out when you feel l" (text) | 4 | 16px | 2.05 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles | 1440 | `input` "Search articles" (text-dim) | 1 | 15px | 2.10 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/keep-the-talk-going | 390 | `h4` "Do not close the door with y" (text) | 5 | 16px | 2.25 | 4.5 | canvas |
| #/articles/keep-the-talk-going | 390 | `p` "People often expect a deeper" (text) | 9 | 15px | 2.30 | 4.5 | canvas |
| #/articles/keep-the-talk-going | 390 | `li` ""Did you have a good weekend" (text) | 2 | 15px | 2.43 | 4.5 | canvas |
| #/articles/keep-the-talk-going | 390 | `em` "how" (text) | 2 | 15px | 2.57 | 4.5 | canvas |
| #/articles/keep-the-talk-going | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.80 | 4.5 | glass header.frame |
| #/articles/keep-the-talk-going | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.82 | 4.5 | glass header.frame |
| #/articles/keep-the-talk-going | 390 | `h1` "Articles - How to keep a con" (text) | 1 | 22.6px | 4.20 | 4.5 | glass header.frame |
| #/articles/keep-the-talk-going | 1440 | `em` "how" (text) | 2 | 15px | 1.98 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/keep-the-talk-going | 1440 | `p` "or" (text) | 9 | 15px | 2.03 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/keep-the-talk-going | 1440 | `li` ""Is work busy?" - "Pretty bu" (text) | 2 | 15px | 2.04 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/keep-the-talk-going | 1440 | `h4` "Ask open and follow-up quest" (text) | 5 | 16px | 2.28 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/reaching-out-when-lonely | 390 | `p` ")." (text) | 8 | 15px | 2.21 | 4.5 | canvas |
| #/articles/reaching-out-when-lonely | 390 | `a` "How to keep a conversation g" (text) | 1 | 15px | 2.27 | 4.5 | canvas |
| #/articles/reaching-out-when-lonely | 390 | `h4` "A small hello" (text) | 6 | 16px | 2.37 | 4.5 | canvas |
| #/articles/reaching-out-when-lonely | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.80 | 4.5 | glass header.frame |
| #/articles/reaching-out-when-lonely | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.82 | 4.5 | glass header.frame |
| #/articles/reaching-out-when-lonely | 390 | `h1` "Articles - Reaching out when" (text) | 1 | 22.6px | 4.20 | 4.5 | glass header.frame |
| #/articles/reaching-out-when-lonely | 1440 | `p` "When someone answers, stay w" (text) | 8 | 15px | 1.97 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/reaching-out-when-lonely | 1440 | `a` "How to keep a conversation g" (text) | 1 | 15px | 2.02 | 4.5 | n/a (1440 run, same component as 390) |
| #/articles/reaching-out-when-lonely | 1440 | `h4` "When loneliness is heavy" (text) | 6 | 16px | 2.41 | 4.5 | n/a (1440 run, same component as 390) |
| #/body | 390 | `textarea[data-testid=body-note]` "Note" (text-dim) | 1 | 15px | 1.19 | 4.5 | fill textarea. |
| #/body | 390 | `[body-page] span.count` "0 of 8" (text-dim) | 1 | 13px | 1.22 | 4.5 | canvas |
| #/body | 390 | `[body-page] p.hint` "Tap the body where you feel " (text-dim) | 1 | 13px | 1.22 | 4.5 | canvas |
| #/body | 390 | `[body-page] span.value` "-" (text-dim) | 1 | 13px | 1.38 | 4.5 | canvas |
| #/body | 390 | `[body-page] span` "full of strength" (text-dim) | 6 | 12px | 1.41 | 4.5 | canvas |
| #/body | 390 | `[body-page] button.chip` "Restless" (text) | 8 | 15px | 1.65 | 4.5 | fill div.band |
| #/body | 390 | `button.chip.whole[data-testid=body-whole]` "Whole body" (text) | 1 | 15px | 1.75 | 4.5 | glass button.chip.whole |
| #/body | 390 | `[body-page] h2#places-h` "Places" (text) | 1 | 16px | 1.94 | 4.5 | canvas |
| #/body | 390 | `[body-page] span.name` "Energy" (text) | 3 | 15px | 2.03 | 4.5 | canvas |
| #/body | 390 | `button.btn.primary.save[data-testid=body-save]` "Save to the journal" (ink, opacity 0.40) | 1 | 15px | 2.27 | 4.5 | glass button.btn.primary |
| #/body | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/body | 390 | `h1` "Body" (text) | 1 | 22.6px | 4.24 | 4.5 | glass header.frame |
| #/body | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/collection | 390 | `[collection] p.hint` "Each logged day lights a win" (text-dim) | 1 | 13px | 1.19 | 4.5 | canvas |
| #/collection | 390 | `[collection] h3.group-label#lights-title` "Lights in your city" (text-dim) | 1 | 13px | 1.20 | 4.5 | canvas |
| #/collection | 390 | `[collection] p.empty` "When two feelings meet in on" (text-dim) | 1 | 13px | 1.21 | 4.5 | canvas |
| #/collection | 390 | `[collection] h3.group-label#blends-title` "Blends you found" (text-dim) | 1 | 13px | 1.25 | 4.5 | canvas |
| #/collection | 390 | `[collection] span.count` "1 lit" (text-dim) | 1 | 13px | 1.31 | 4.5 | canvas |
| #/collection | 390 | `[collection] p.caption` "Tap a drop to see its day." (text-dim) | 1 | 13px | 1.39 | 4.5 | canvas |
| #/collection | 390 | `[collection] a.btn` "Open the city" (text) | 1 | 15px | 1.79 | 4.5 | glass a.btn |
| #/collection | 390 | `[collection] h3.group-label#shelf-title` "Drops" (text-dim) | 1 | 13px | 1.82 | 4.5 | canvas |
| #/collection | 390 | `[collection] span.name` "Storm quarter" (text) | 1 | 15px | 1.90 | 4.5 | canvas |
| #/collection | 390 | `[collection] p.intro` "Every day you write how you " (text-dim) | 1 | 15px | 2.22 | 4.5 | canvas |
| #/collection | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/collection | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/collection | 390 | `h1` "Collection" (text) | 1 | 22.6px | 4.31 | 4.5 | glass header.frame |
| #/compass | 390 | `[compass] a.btn` "Choose my values" (text) | 1 | 15px | 2.60 | 4.5 | glass a.btn |
| #/compass | 390 | `p.intro[data-testid=compass-empty]` "Pick your values first (3 to" (text) | 1 | 15px | 3.59 | 4.5 | canvas |
| #/compass | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/compass | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/compass | 390 | `h1` "Values compass" (text) | 1 | 22.6px | 4.42 | 4.5 | glass header.frame |
| #/design | 390 | `[design] input` "Type here" (text-dim) | 1 | 15px | 1.10 | 4.5 | fill input. |
| #/design | 390 | `[design] p.hint` "Feeling several things? Name" (text-dim) | 1 | 12.9px | 1.17 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] span.value` "Automatic (English)" (text-dim) | 4 | 15px | 1.20 | 4.5 | fill button.trigger |
| #/design | 390 | `[design] figcaption` "One feeling" (text-dim) | 6 | 12px | 1.22 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] label` "Search" (text-dim) | 4 | 13px | 1.22 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] button.btn` "Not available" (text, opacity 0.40) | 3 | 15px | 1.22 | 4.5 | glass button.btn |
| #/design | 390 | `[design] button.chip` "Not available" (text, opacity 0.40) | 14 | 15px | 1.28 | 4.5 | glass button.chip |
| #/design | 390 | `[design] span` "high" (text-dim) | 2 | 12px | 1.47 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] button` "Tab 2" (text) | 2 | 15px | 1.55 | 4.5 | glass div.seg |
| #/design | 390 | `button.btn[data-testid=design-sheet-open]` "Open a sheet" (text) | 1 | 15px | 1.59 | 4.5 | glass button.btn |
| #/design | 390 | `[design] a.chip` "Sheet" (text) | 13 | 15px | 1.67 | 4.5 | glass a.chip |
| #/design | 390 | `[design] p.note` "Bring the mouse close to a d" (text-dim) | 1 | 13px | 1.71 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] p` "Inside a sentence, an action" (text) | 4 | 15px | 1.72 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-tabs` "Segmented tabs" (text) | 1 | 16px | 1.75 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-bead` "Glass bead" (text) | 1 | 16px | 1.76 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] a.inline` "text link" (text) | 1 | 15px | 1.76 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] span.name` "Language" (text) | 4 | 15px | 1.82 | 4.5 | fill button.trigger |
| #/design | 390 | `[design] h3#h-chip` "Chips" (text) | 1 | 16px | 1.83 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-input` "Text input and search" (text) | 1 | 16px | 1.83 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-choice` "Choice panel" (text) | 1 | 16px | 1.89 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-frame` "Header and footer band" (text) | 1 | 16px | 1.89 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-sheet` "Sheet" (text) | 1 | 16px | 1.91 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] p.intro` "Every piece the app is built" (text-dim) | 1 | 13px | 1.99 | 4.5 | canvas |
| #/design | 390 | `[design] h3#h-drop` "Feeling drops" (text) | 1 | 16px | 2.01 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-toggle` "Toggle" (text) | 1 | 16px | 2.09 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-toast` "Toast" (text) | 1 | 16px | 2.15 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-button` "Buttons" (text) | 1 | 16px | 2.18 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] h3#h-scale` "Slider, scale and day rating" (text) | 1 | 16px | 2.20 | 4.5 | glass section.glass-card |
| #/design | 390 | `[design] button.btn.primary` "Not available" (ink, opacity 0.40) | 1 | 15px | 2.32 | 4.5 | glass button.btn.primary |
| #/design | 390 | `[design] h3#h-card` "Card" (text) | 1 | 16px | 2.49 | 4.5 | canvas |
| #/design | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.85 | 4.5 | glass header.frame |
| #/design | 390 | `h1` "Design manual" (text) | 1 | 22.6px | 3.89 | 4.5 | glass header.frame |
| #/design | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.04 | 4.5 | glass header.frame |
| #/help | 390 | `[help-toc] a.topic` "The system of emotions" (text) | 4 | 16px | 1.70 | 4.5 | glass ul.toc.glass-card |
| #/help | 390 | `button.btn.more` "More topics" (text) | 1 | 15px | 1.82 | 4.5 | glass button.btn.more |
| #/help | 390 | `input` "Search the help" (text-dim) | 1 | 15px | 1.90 | 4.5 | glass input. |
| #/help | 390 | `h3` "Contents" (text) | 1 | 16px | 2.10 | 4.5 | canvas |
| #/help | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/help | 390 | `h1` "Help" (text) | 1 | 22.6px | 4.23 | 4.5 | glass header.frame |
| #/help | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/help | 1440 | `input` "Search the help" (text-dim) | 1 | 15px | 2.10 | 4.5 | n/a (1440 run, same component as 390) |
| #/help | 1440 | `[help-toc] a.topic` "The system of emotions" (text) | 4 | 16px | 2.21 | 4.5 | n/a (1440 run, same component as 390) |
| #/help | 1440 | `button.btn.more` "More topics" (text) | 1 | 15px | 2.31 | 4.5 | n/a (1440 run, same component as 390) |
| #/help | 1440 | `h3` "Contents" (text) | 1 | 16px | 3.27 | 4.5 | n/a (1440 run, same component as 390) |
| #/help/city | 390 | `strong` "move" (text) | 8 | 15px | 2.26 | 4.5 | canvas |
| #/help/city | 390 | `li` ": surprise, mixed feelings a" (text) | 6 | 15px | 2.28 | 4.5 | canvas |
| #/help/city | 390 | `p` "Your place in the city is th" (text) | 5 | 15px | 2.29 | 4.5 | canvas |
| #/help/city | 390 | `h4` "How it moves" (text) | 3 | 16px | 2.32 | 4.5 | canvas |
| #/help/city | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.80 | 4.5 | glass header.frame |
| #/help/city | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.82 | 4.5 | glass header.frame |
| #/help/city | 390 | `h1` "Help - Your city" (text) | 1 | 22.6px | 4.09 | 4.5 | glass header.frame |
| #/help/how | 390 | `strong` "maybe" (text) | 11 | 15px | 2.15 | 4.5 | canvas |
| #/help/how | 390 | `p` "," (text) | 17 | 15px | 2.16 | 4.5 | canvas |
| #/help/how | 390 | `h4` "What now" (text) | 5 | 16px | 2.26 | 4.5 | canvas |
| #/help/how | 390 | `a` "What now, and why" (text) | 1 | 15px | 2.33 | 4.5 | canvas |
| #/help/how | 390 | `h1` "Help - How FeelTuner works" (text) | 1 | 22.6px | 3.69 | 4.5 | glass header.frame |
| #/help/how | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.76 | 4.5 | glass header.frame |
| #/help/how | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.05 | 4.5 | glass header.frame |
| #/help/how | 1440 | `p` ". Over days and weeks the en" (text) | 17 | 15px | 1.90 | 4.5 | n/a (1440 run, same component as 390) |
| #/help/how | 1440 | `strong` "journal" (text) | 11 | 15px | 1.98 | 4.5 | n/a (1440 run, same component as 390) |
| #/help/how | 1440 | `a` "What now, and why" (text) | 1 | 15px | 2.02 | 4.5 | n/a (1440 run, same component as 390) |
| #/help/how | 1440 | `h4` "Journal and city" (text) | 4 | 16px | 2.52 | 4.5 | n/a (1440 run, same component as 390) |
| #/help/mixed | 390 | `li` ": angry that something is wr" (text) | 3 | 15px | 2.28 | 4.5 | canvas |
| #/help/mixed | 390 | `p` "When a pair has no name, Fee" (text) | 4 | 15px | 2.28 | 4.5 | canvas |
| #/help/mixed | 390 | `strong` "Injustice" (text) | 3 | 15px | 2.35 | 4.5 | canvas |
| #/help/mixed | 390 | `h4` "Why it helps" (text) | 2 | 16px | 2.37 | 4.5 | canvas |
| #/help/mixed | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.76 | 4.5 | glass header.frame |
| #/help/mixed | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.84 | 4.5 | glass header.frame |
| #/help/mixed | 390 | `h1` "Help - Mixed feelings" (text) | 1 | 22.6px | 4.02 | 4.5 | glass header.frame |
| #/help/system | 390 | `strong` "Loss and low energy" (text) | 10 | 15px | 2.23 | 4.5 | canvas |
| #/help/system | 390 | `li` ": disappointment, sadness, g" (text) | 18 | 15px | 2.25 | 4.5 | canvas |
| #/help/system | 390 | `h4` "Why precise naming helps" (text) | 4 | 16px | 2.26 | 4.5 | canvas |
| #/help/system | 390 | `p` "The questions in Tune use ex" (text) | 7 | 15px | 2.29 | 4.5 | canvas |
| #/help/system | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.76 | 4.5 | glass header.frame |
| #/help/system | 390 | `h1` "Help - The system of emotion" (text) | 1 | 22.6px | 3.77 | 4.5 | glass header.frame |
| #/help/system | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.97 | 4.5 | glass header.frame |
| #/journal | 390 | `span.meta` "01:59 AM · Myself" (text-dim) | 2 | 13px | 1.34 | 4.5 | glass ul.list.glass-card |
| #/journal | 390 | `input[data-testid=journal-search]` "Search" (text-dim) | 1 | 15px | 1.39 | 4.5 | glass input. |
| #/journal | 390 | `h3` "Friday, December 18" (text-dim) | 1 | 13px | 1.49 | 4.5 | canvas |
| #/journal | 390 | `button.btn` "Add a key event" (text) | 1 | 15px | 2.04 | 4.5 | glass button.btn |
| #/journal | 390 | `span` "Anger" (text) | 3 | 16px | 2.06 | 4.5 | glass ul.list.glass-card |
| #/journal | 390 | `button.chip` "Filters" (text) | 1 | 15px | 2.25 | 4.5 | glass button.chip |
| #/journal | 390 | `[anchor-shelf] p.muted` "Your best moments and steps " (text) | 1 | 15px | 2.53 | 4.5 | glass details.shelf.glass-card |
| #/journal | 390 | `[anchor-shelf] summary` "Anchors" (text) | 1 | 16px | 2.93 | 4.5 | glass details.shelf.glass-card |
| #/journal | 390 | `a` "Patterns" (text) | 2 | 15px | 3.42 | 4.5 | glass div.seg.tablist |
| #/journal | 1440 | `span.meta` "01:53 AM · Myself" (text-dim) | 2 | 13px | 1.77 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `input[data-testid=journal-search]` "Search" (text-dim) | 1 | 15px | 1.94 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `h3` "Friday, December 18" (text-dim) | 1 | 13px | 2.12 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `span` "Anger" (text) | 3 | 16px | 2.73 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `button.chip` "Filters" (text) | 1 | 15px | 3.28 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `[anchor-shelf] p.muted` "Your best moments and steps " (text) | 1 | 15px | 3.38 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `button.btn` "Add a key event" (text) | 1 | 15px | 3.40 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal | 1440 | `[anchor-shelf] summary` "Anchors" (text) | 1 | 16px | 3.86 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal/city | 390 | `span` "Bright square" (text) | 7 | 13px | 1.69 | 4.5 | canvas |
| #/journal/city | 390 | `p.note` "Your city is just starting. " (text-dim) | 1 | 13px | 1.77 | 4.5 | canvas |
| #/journal/city | 390 | `strong.place[data-testid=city-here]` "Storm quarter" (text) | 1 | 16px | 3.60 | 4.5 | canvas |
| #/journal/city | 390 | `span.now` "You are in" (text) | 1 | 16.3px | 3.64 | 4.5 | canvas |
| #/journal/city | 390 | `a` "Entries" (text) | 2 | 15px | 3.90 | 4.5 | glass div.seg.tablist |
| #/journal/city | 1440 | `span` "Bright square" (text) | 7 | 13px | 2.00 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal/city | 1440 | `p.note` "Your city is just starting. " (text-dim) | 1 | 13px | 2.69 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal/stats | 390 | `p` "Patterns need a few more ent" (text-dim) | 1 | 15px | 2.18 | 4.5 | canvas |
| #/journal/stats | 390 | `button.chip` "Log a feeling" (text) | 1 | 15px | 2.52 | 4.5 | glass button.chip |
| #/journal/stats | 390 | `span` "?" (text) | 1 | 15px | 3.18 | 4.5 | fill span. |
| #/journal/stats | 390 | `a` "Entries" (text) | 2 | 15px | 3.68 | 4.5 | glass div.seg.tablist |
| #/journal/stats | 1440 | `p` "Patterns need a few more ent" (text-dim) | 1 | 15px | 3.10 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal/stats | 1440 | `button.chip` "Log a feeling" (text) | 1 | 15px | 3.55 | 4.5 | n/a (1440 run, same component as 390) |
| #/journal/stats | 1440 | `span` "?" (text) | 1 | 15px | 4.17 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 390 | `[me-people] input` "Name" (text-dim) | 2 | 15px | 1.25 | 4.5 | fill input. |
| #/me | 390 | `[new-group] span.value` "Family" (text-dim) | 1 | 15px | 1.30 | 4.5 | fill button.trigger |
| #/me | 390 | `[me-people] button.btn` "Add" (text, opacity 0.40) | 6 | 15px | 1.36 | 4.5 | glass button.btn |
| #/me | 390 | `[me-needs] span.hint` "From people around me" (text-dim) | 6 | 13px | 1.40 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-tuning] p.hint` "The categories the question " (text-dim) | 6 | 13px | 1.47 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-tuning] p.group-label` "Conversation questions" (text-dim) | 2 | 13px | 1.48 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-people] span.group-name` "Neighbours" (text-dim) | 5 | 12px | 1.53 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-needs] textarea` "One line each, for example: " (text-dim) | 1 | 15px | 1.59 | 4.5 | fill textarea. |
| #/me | 390 | `[me-day-areas] button.chip` "Inner calm" (text) | 8 | 15px | 1.78 | 4.5 | glass button.chip |
| #/me | 390 | `[profiles] label.field` "Name" (text-dim) | 1 | 13px | 1.94 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[new-group] span.name` "Group" (text) | 24 | 15px | 2.03 | 4.5 | fill button.trigger |
| #/me | 390 | `[me-about] dt` "Living in now" (text-dim) | 3 | 13px | 2.08 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[profiles] a.btn` "How profiles, PIN and guest " (text) | 1 | 15px | 2.19 | 4.5 | glass a.btn |
| #/me | 390 | `[profiles] h3#profiles-title` "People on this device" (text) | 1 | 16px | 2.37 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-desired] summary` "Where I want to get" (text) | 6 | 16px | 2.47 | 4.5 | glass details.row.glass-card |
| #/me | 390 | `[me-about] dd` "Storm quarter" (text) | 3 | 13px | 3.16 | 4.5 | glass details.row.glass-card |
| #/me | 1440 | `[me-needs] textarea` "One line each, for example: " (text-dim) | 1 | 15px | 1.36 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-people] p.hint` "Your people under their grou" (text-dim) | 6 | 13px | 1.44 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-people] input` "Name" (text-dim) | 2 | 15px | 1.45 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-people] button.btn` "Add" (text, opacity 0.40) | 6 | 15px | 1.63 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-needs] span.hint` "From my partner" (text-dim) | 6 | 13px | 1.71 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[new-group] span.value` "Family" (text-dim) | 1 | 15px | 1.72 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-people] span.group-name` "Family" (text-dim) | 5 | 12px | 1.78 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-desired] button.chip` "Closeness" (text) | 10 | 15px | 1.90 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-tuning] p.group-label` "Conversation questions" (text-dim) | 2 | 13px | 1.91 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[profiles] label.field` "Name" (text-dim) | 1 | 13px | 2.32 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[profiles] a.btn` "How profiles, PIN and guest " (text) | 1 | 15px | 2.49 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-people] summary` "People and groups" (text) | 5 | 16px | 2.54 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-about] dt` "Living in now" (text-dim) | 3 | 13px | 2.66 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[new-group] span.name` "Group" (text) | 24 | 15px | 2.71 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[profiles] h3#profiles-title` "People on this device" (text) | 1 | 16px | 3.15 | 4.5 | n/a (1440 run, same component as 390) |
| #/me | 1440 | `[me-about] dd` "Storm quarter" (text) | 3 | 13px | 3.90 | 4.5 | n/a (1440 run, same component as 390) |
| #/new | 390 | `span.name` "Loss and low energy" (text) | 11 | 12px | 1.78 | 4.5 | dialog on canvas (no panel) |
| #/new | 390 | `span.name.kind-name` "Partner" (text) | 6 | 12px | 2.28 | 4.5 | dialog on canvas (no panel) |
| #/new | 390 | `p.say` "What do you feel?" (text) | 1 | 15px | 3.25 | 4.5 | sheet/dialog glass div.says |
| #/new | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.97 | 4.5 | glass header.frame |
| #/new | 390 | `h1` "New entry" (text) | 1 | 22.6px | 4.03 | 4.5 | glass header.frame |
| #/new | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.11 | 4.5 | glass header.frame |
| #/park | 390 | `p.note[data-testid=park-empty]` "Nothing parked. Your head is" (text-dim) | 1 | 13px | 1.35 | 4.5 | canvas |
| #/park | 390 | `textarea[data-testid=park-input]` "One thought at a time" (text-dim) | 1 | 15px | 1.60 | 4.5 | fill textarea. |
| #/park | 390 | `button.btn.primary[data-testid=park-add]` "Park it" (ink, opacity 0.40) | 1 | 15px | 2.23 | 4.5 | glass button.btn.primary |
| #/park | 390 | `[park] p.intro` "Write a thought down to get " (text) | 1 | 15px | 3.52 | 4.5 | canvas |
| #/park | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/park | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/park | 390 | `h1` "Park your thoughts" (text) | 1 | 22.6px | 4.44 | 4.5 | glass header.frame |
| #/people | 390 | `[people-empty] p.muted` "Nobody yet." (text-dim) | 3 | 13px | 1.15 | 4.5 | glass section.block.glass-card |
| #/people | 390 | `label.btn.file` "Open a file" (text) | 1 | 15px | 1.56 | 4.5 | glass label.btn.file |
| #/people | 390 | `button.btn[data-testid=people-mine]` "Show my code" (text) | 1 | 15px | 1.63 | 4.5 | glass button.btn |
| #/people | 390 | `button.btn` "Scan a code" (text) | 1 | 15px | 1.63 | 4.5 | glass button.btn |
| #/people | 390 | `h3#peers-title` "Paired with me" (text) | 1 | 16px | 1.72 | 4.5 | glass section.block.glass-card |
| #/people | 390 | `h3#pair-title` "Pair with someone" (text) | 1 | 16px | 2.35 | 4.5 | glass section.block.glass-card |
| #/people | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/people | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/people | 390 | `h1` "People close to me" (text) | 1 | 22.6px | 4.44 | 4.5 | glass header.frame |
| #/people | 1440 | `[people-empty] p.muted` "Nobody yet." (text-dim) | 3 | 13px | 1.14 | 4.5 | n/a (1440 run, same component as 390) |
| #/people | 1440 | `label.btn.file` "Open a file" (text) | 1 | 15px | 1.78 | 4.5 | n/a (1440 run, same component as 390) |
| #/people | 1440 | `button.btn` "Scan a code" (text) | 1 | 15px | 1.95 | 4.5 | n/a (1440 run, same component as 390) |
| #/people | 1440 | `button.btn[data-testid=people-mine]` "Show my code" (text) | 1 | 15px | 2.33 | 4.5 | n/a (1440 run, same component as 390) |
| #/people | 1440 | `h3#peers-title` "Paired with me" (text) | 1 | 16px | 2.54 | 4.5 | n/a (1440 run, same component as 390) |
| #/people | 1440 | `h3#pair-title` "Pair with someone" (text) | 1 | 16px | 3.72 | 4.5 | n/a (1440 run, same component as 390) |
| #/profiles | 390 | `button.btn[data-testid=chooser-guest]` "Start guest mode" (text, opacity 0.40) | 1 | 15px | 1.38 | 4.5 | glass button.btn |
| #/profiles | 390 | `[profile-chooser] p.hint` "Set a PIN for your own profi" (text-dim) | 3 | 13px | 1.44 | 4.5 | canvas |
| #/profiles | 390 | `[profile-chooser] h3.group-label` "Guest mode" (text-dim) | 2 | 13px | 1.67 | 4.5 | canvas |
| #/profiles | 390 | `[profile-chooser] a.btn` "Add a person" (text) | 1 | 15px | 2.06 | 4.5 | glass a.btn |
| #/profiles | 390 | `[chooser-mode] button.chip` "Child" (text) | 1 | 15px | 2.54 | 4.5 | glass button.chip |
| #/questions | 390 | `button.btn[data-testid=home-body]` "Body signals" (text) | 1 | 15px | 1.70 | 4.5 | glass button.btn |
| #/questions | 390 | `[home-drops] span.name` "Disgust" (text) | 5 | 13px | 1.82 | 4.5 | canvas |
| #/questions | 390 | `h1.greeting` "How do you feel, Eva?" (text) | 1 | 19.1px | 4.25 | 4.5 | glass header.frame |
| #/questions | 390 | `span.dash` "–" (text) | 1 | 19.1px | 4.36 | 4.5 | glass header.frame |
| #/questions | 390 | `span.context` "FeelTuner" (text) | 1 | 19.1px | 4.44 | 4.5 | glass header.frame |
| #/settings | 390 | `[data-settings] h4.group-label` "Delete everything on this de" (text-dim) | 3 | 13px | 1.13 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[data-settings] p.hint` "At least 8 characters. Witho" (text-dim) | 17 | 13px | 1.16 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[relay-settings] h3.group-label#relay-title` "Connect through a server" (text-dim) | 1 | 13px | 1.18 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `button.btn[data-testid=relay-restore-find]` "Find my backups" (text, opacity 0.40) | 1 | 15px | 1.21 | 4.5 | glass button.btn |
| #/settings | 390 | `button.btn[data-testid=export-encrypted]` "Export encrypted file" (text, opacity 0.40) | 1 | 15px | 1.23 | 4.5 | glass button.btn |
| #/settings | 390 | `[share-settings] h3.group-label#share-settings-title` "Sharing and closeness" (text-dim) | 1 | 13px | 1.24 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[data-settings] span` "Password for the file" (text-dim) | 3 | 13px | 1.25 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `input[data-testid=relay-url]` "https://" (text-dim) | 1 | 15px | 1.27 | 4.5 | fill input. |
| #/settings | 390 | `[about] dt` "Version" (text-dim) | 4 | 13px | 1.27 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `p.hint[data-testid=data-last]` "No backup yet · your browser" (text-dim) | 1 | 13px | 1.31 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[storage-settings] h3.group-label#storage-title` "My storage" (text-dim) | 1 | 13px | 1.33 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[relay-settings] label.field` "Server address" (text-dim) | 3 | 13px | 1.41 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[ai-settings] h3.group-label#ai-title` "Smart suggestions on this de" (text-dim) | 1 | 13px | 1.43 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[install] a.btn` "Read more about installing a" (text) | 3 | 15px | 1.51 | 4.5 | glass a.btn |
| #/settings | 390 | `button.btn[data-testid=export-plain]` "Export JSON" (text) | 1 | 15px | 1.59 | 4.5 | glass button.btn |
| #/settings | 390 | `a.btn[data-testid=open-people]` "People close to me" (text) | 1 | 15px | 1.59 | 4.5 | glass a.btn |
| #/settings | 390 | `button.btn[data-testid=wipe]` "Delete everything on this de" (text) | 1 | 15px | 1.60 | 4.5 | glass button.btn |
| #/settings | 390 | `[language-picker] span.value` "Automatic (English)" (text-dim) | 1 | 15px | 1.64 | 4.5 | fill button.trigger |
| #/settings | 390 | `[share-level] button.chip` "Feeling" (text) | 14 | 15px | 1.65 | 4.5 | glass button.chip |
| #/settings | 390 | `a.btn[data-testid=about-design]` "Design manual" (text) | 1 | 15px | 1.66 | 4.5 | glass a.btn |
| #/settings | 390 | `[data-settings] h3.group-label#data-title` "Your data" (text-dim) | 1 | 13px | 1.69 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `p[data-testid=install-steps]` "In your browser menu, choose" (text) | 1 | 15px | 1.70 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[install] p` "Installed, FeelTuner opens l" (text) | 3 | 15px | 1.76 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[data-settings] label.btn.file` "Choose a backup file" (text) | 1 | 15px | 1.80 | 4.5 | glass label.btn.file |
| #/settings | 390 | `[about] dd` "Code MIT, texts CC BY 4.0" (text) | 3 | 13px | 1.86 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[about] h3#about-title` "About" (text) | 1 | 16px | 1.87 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[fold-share] summary` "Sharing and server" (text) | 3 | 16px | 1.88 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[install] h3#install-title` "FeelTuner as an app" (text) | 1 | 16px | 1.92 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[reminder-settings] p.name#reminder-title` "Gentle reminder" (text) | 1 | 16px | 1.96 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `dd[data-testid=ai-runtime]` "The model built into your br" (text) | 1 | 13px | 2.05 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[sound-settings] p.name#sound-title` "Gentle tone" (text) | 1 | 16px | 2.12 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[relay-restore] h3.group-label#relay-restore-title` "Connect to the server and re" (text-dim) | 1 | 13px | 2.16 | 4.5 | glass details.fold.glass-card |
| #/settings | 390 | `[look-settings] p.name` "Less motion" (text) | 1 | 16px | 2.48 | 4.5 | glass section.block.glass-card |
| #/settings | 390 | `[language-picker] span.name` "Language" (text) | 1 | 15px | 2.51 | 4.5 | fill button.trigger |
| #/settings | 390 | `[look-settings] h3#look-title` "Language and motion" (text) | 1 | 16px | 3.39 | 4.5 | glass section.block.glass-card |
| #/settings | 1440 | `[data-settings] p.hint` "Merges by id: new entries ar" (text-dim) | 18 | 13px | 1.20 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `input[data-testid=relay-url]` "https://" (text-dim) | 1 | 15px | 1.29 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `button.btn[data-testid=export-encrypted]` "Export encrypted file" (text, opacity 0.40) | 1 | 15px | 1.36 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[relay-restore] h3.group-label#relay-restore-title` "Connect to the server and re" (text-dim) | 1 | 13px | 1.39 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[ai-settings] h3.group-label#ai-title` "Smart suggestions on this de" (text-dim) | 1 | 13px | 1.43 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[relay-settings] h3.group-label#relay-title` "Connect through a server" (text-dim) | 1 | 13px | 1.44 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `button.btn[data-testid=relay-restore-find]` "Find my backups" (text, opacity 0.40) | 1 | 15px | 1.44 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[need-chips] button.chip` "Reassurance that we are fine" (text) | 14 | 15px | 1.51 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[storage-settings] a.btn` "Read more" (text) | 3 | 15px | 1.55 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[relay-settings] span.hint` "Starts with https:// (http:/" (text-dim) | 1 | 13px | 1.55 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `p.hint[data-testid=data-last]` "No backup yet · your browser" (text-dim) | 1 | 13px | 1.56 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[data-settings] h4.group-label` "Import" (text-dim) | 3 | 13px | 1.56 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[about] dt` "Version" (text-dim) | 4 | 13px | 1.57 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `button.btn[data-testid=export-plain]` "Export JSON" (text) | 1 | 15px | 1.59 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[storage-settings] h3.group-label#storage-title` "My storage" (text-dim) | 1 | 13px | 1.59 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[relay-restore] label.field` "Login name" (text-dim) | 3 | 13px | 1.71 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[data-settings] label.btn.file` "Choose a backup file" (text) | 1 | 15px | 1.80 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `a.btn[data-testid=open-people]` "People close to me" (text) | 1 | 15px | 1.83 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[storage-settings] p` "Your backup is encrypted on " (text) | 3 | 15px | 1.84 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[data-settings] span` "Password for the file" (text-dim) | 3 | 13px | 1.88 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[language-picker] span.value` "Automatic (English)" (text-dim) | 1 | 15px | 1.91 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `button.btn[data-testid=wipe]` "Delete everything on this de" (text) | 1 | 15px | 1.91 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[about] dd` "Code MIT, texts CC BY 4.0" (text) | 3 | 13px | 2.02 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `p[data-testid=install-steps]` "In your browser menu, choose" (text) | 1 | 15px | 2.13 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[fold-sound] summary` "Reminder and suggestions" (text) | 3 | 16px | 2.24 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[share-settings] h3.group-label#share-settings-title` "Sharing and closeness" (text-dim) | 1 | 13px | 2.24 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[reminder-settings] p.name#reminder-title` "Gentle reminder" (text) | 1 | 16px | 2.32 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[install] h3#install-title` "FeelTuner as an app" (text) | 1 | 16px | 2.35 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[about] h3#about-title` "About" (text) | 1 | 16px | 2.38 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[data-settings] h3.group-label#data-title` "Your data" (text-dim) | 1 | 13px | 2.38 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `dd[data-testid=ai-runtime]` "The model built into your br" (text) | 1 | 13px | 2.40 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `a.btn[data-testid=about-design]` "Design manual" (text) | 1 | 15px | 2.50 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[sound-settings] p.name#sound-title` "Gentle tone" (text) | 1 | 16px | 2.70 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[language-picker] span.name` "Language" (text) | 1 | 15px | 2.99 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[look-settings] p.name` "Less motion" (text) | 1 | 16px | 3.08 | 4.5 | n/a (1440 run, same component as 390) |
| #/settings | 1440 | `[look-settings] h3#look-title` "Language and motion" (text) | 1 | 16px | 3.87 | 4.5 | n/a (1440 run, same component as 390) |
| #/talk | 390 | `p.hint[data-testid=talk-pick]` "Pick at least one player." (text-dim) | 1 | 13px | 1.38 | 4.5 | canvas |
| #/talk | 390 | `span.label` "Who plays" (text-dim) | 1 | 13px | 1.73 | 4.5 | canvas |
| #/talk | 390 | `button.chip` "Eva" (text) | 1 | 15px | 2.16 | 4.5 | glass button.chip |
| #/talk | 390 | `p.hint` "Pick who plays. Each turn gi" (text-dim) | 1 | 13px | 2.26 | 4.5 | canvas |
| #/talk | 390 | `button.btn.primary[data-testid=talk-ask]` "First question" (ink, opacity 0.40) | 1 | 15px | 2.29 | 4.5 | glass button.btn.primary |
| #/talk | 390 | `button` "Partner" (text) | 1 | 15px | 2.53 | 4.5 | glass div.seg |
| #/talk | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.19 | 4.5 | glass header.frame |
| #/talk | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 4.28 | 4.5 | glass header.frame |
| #/talk | 390 | `h1` "Conversations" (text) | 1 | 22.6px | 4.39 | 4.5 | glass header.frame |
| firstrun-0 | 390 | `button.btn.skip[data-testid=firstrun-skip]` "Skip" (text) | 1 | 15px | 2.91 | 4.5 | sheet/dialog glass button.btn.skip |
| firstrun-1 | 390 | `button.btn.skip[data-testid=firstrun-skip]` "Skip" (text) | 1 | 15px | 2.92 | 4.5 | sheet/dialog glass button.btn.skip |
| firstrun-1 | 390 | `span` "Fewer feelings and simple wo" (text-dim) | 1 | 13px | 3.12 | 4.5 | sheet/dialog fill button.choice |
| firstrun-1 | 390 | `label` "What should I call you? (opt" (text-dim) | 1 | 13px | 3.99 | 4.5 | sheet/dialog glass div.card |
| firstrun-1 | 1440 | `span` "Fewer feelings and simple wo" (text-dim) | 1 | 13px | 3.20 | 4.5 | n/a (1440 run, same component as 390) |
| firstrun-2 | 390 | `button.btn.skip[data-testid=firstrun-skip]` "Skip" (text) | 1 | 15px | 2.79 | 4.5 | sheet/dialog glass button.btn.skip |
| firstrun-2 | 390 | `p.hint` "Your feelings stay yours: no" (text-dim) | 2 | 13px | 4.06 | 4.5 | sheet/dialog glass div.card |
| firstrun-2 | 390 | `p.small` "You can change this any time" (text-dim) | 1 | 13px | 4.09 | 4.5 | sheet/dialog glass div.card |
| firstrun-2 | 390 | `p.hint[data-testid=firstrun-ai-body]` "Your browser has a small AI " (text-dim) | 1 | 13px | 4.25 | 4.5 | sheet/dialog glass div.card |
| firstrun-2 | 1440 | `p.hint` "If you allow it, this device" (text-dim) | 1 | 13px | 4.46 | 4.5 | n/a (1440 run, same component as 390) |
| overlay:composer-1 | 390 | `[home-drops] span.name` "Disgust" (text) | 5 | 13px | 2.21 | 4.5 | canvas |
| overlay:composer-1 | 390 | `button.btn[data-testid=home-body]` "Body signals" (text) | 1 | 15px | 2.24 | 4.5 | glass button.btn |
| overlay:composer-1 | 390 | `p.sr-only` "Today: Anger, Calm, Worry" (text) | 1 | 15px | 3.26 | 4.5 | canvas |
| overlay:composer-1 | 390 | `h1.greeting` "How do you feel, Eva?" (text) | 1 | 19.1px | 3.86 | 4.5 | glass header.frame |
| overlay:composer-1 | 390 | `span.context` "FeelTuner" (text) | 1 | 19.1px | 3.92 | 4.5 | glass header.frame |
| overlay:composer-1 | 390 | `span.dash` "–" (text) | 1 | 19.1px | 3.97 | 4.5 | glass header.frame |
| overlay:composer-2 | 390 | `span.name` "Obstacle and confrontation" (text-dim) | 6 | 12px | 1.50 | 4.5 | dialog on canvas (no panel) |
| overlay:composer-2 | 390 | `span.name.kind-name` "Diary" (text) | 6 | 12px | 2.82 | 4.5 | dialog on canvas (no panel) |
| overlay:composer-2 | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.68 | 4.5 | glass header.frame |
| overlay:composer-2 | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.78 | 4.5 | glass header.frame |
| overlay:composer-2 | 390 | `p.say` "Feelings that warn you of da" (text) | 1 | 15px | 3.95 | 4.5 | sheet/dialog glass div.says |
| overlay:composer-2 | 390 | `h1` "New entry" (text) | 1 | 22.6px | 4.11 | 4.5 | glass header.frame |
| overlay:composer-3-confirm | 390 | `span.name` "Family" (text) | 7 | 12px | 2.11 | 4.5 | dialog on canvas (no panel) |
| overlay:composer-3-confirm | 390 | `span.name.kind-name` "Diary" (text) | 6 | 12px | 2.73 | 4.5 | dialog on canvas (no panel) |
| overlay:composer-3-confirm | 390 | `p.say.short` "Where does it come from?" (text) | 1 | 15px | 3.81 | 4.5 | sheet/dialog glass div.says |
| overlay:composer-3-confirm | 390 | `li` "Myself" (text) | 1 | 11.3px | 3.84 | 4.5 | sheet/dialog glass div.says |
| overlay:composer-3-confirm | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.89 | 4.5 | glass header.frame |
| overlay:composer-3-confirm | 390 | `span.dash` "–" (text) | 1 | 22.6px | 4.03 | 4.5 | glass header.frame |
| overlay:composer-3-confirm | 390 | `h1` "New entry" (text) | 1 | 22.6px | 4.37 | 4.5 | glass header.frame |
| overlay:entry-sheet | 390 | `span.value` "Any" (text-dim) | 2 | 15px | 1.22 | 4.5 | fill button.trigger |
| overlay:entry-sheet | 390 | `input[data-testid=journal-search]` "Search" (text-dim) | 1 | 15px | 1.41 | 4.5 | glass input. |
| overlay:entry-sheet | 390 | `span.label#journal-period` "Time" (text-dim) | 1 | 13px | 1.69 | 4.5 | glass div.filters.glass-card |
| overlay:entry-sheet | 390 | `span.meta` "01:59 AM · Myself" (text-dim) | 1 | 13px | 1.89 | 4.5 | glass ul.list.glass-card |
| overlay:entry-sheet | 390 | `span.name` "Family" (text) | 4 | 15px | 1.92 | 4.5 | fill button.trigger |
| overlay:entry-sheet | 390 | `button.chip` "Last 7 days" (text) | 4 | 15px | 1.99 | 4.5 | glass button.chip |
| overlay:entry-sheet | 390 | `button.btn` "Add a key event" (text) | 1 | 15px | 2.06 | 4.5 | glass button.btn |
| overlay:entry-sheet | 390 | `h3` "Friday, December 18" (text-dim) | 1 | 13px | 2.15 | 4.5 | canvas |
| overlay:entry-sheet | 390 | `[anchor-shelf] summary` "Anchors" (text) | 1 | 16px | 2.43 | 4.5 | glass details.shelf.glass-card |
| overlay:entry-sheet | 390 | `a` "Patterns" (text) | 2 | 15px | 2.81 | 4.5 | glass div.seg.tablist |
| overlay:entry-sheet | 390 | `span.context` "FeelTuner" (text) | 1 | 22.6px | 3.79 | 4.5 | glass header.frame |
| overlay:entry-sheet | 390 | `span.dash` "–" (text) | 1 | 22.6px | 3.90 | 4.5 | glass header.frame |
| overlay:entry-sheet | 390 | `h1` "Journal" (text) | 1 | 22.6px | 4.09 | 4.5 | glass header.frame |

## Themes - th-01

2026-12-18, 390x844, same method and views (934 texts), today's WebGL background unchanged
(th-02 lightens it). `crawl.mjs` takes `--theme light|dark --contrast standard|high` (set through
`theme-state.svelte.ts`, so it is stored and every navigation keeps it) and prints a summary per
surface; `FT_BASE` overrides the dev server URL. `split.mjs <tag>` splits the fails off the liquid
into page header, disabled and other. Rows: `rows-390-<theme>-<contrast>.json`.

Tuned in light standard (only text/glass tokens): `--text-dim` oklch(0.42) -> oklch(0.36 0.03 270)
(hints on cards were 3.1-4.5), `--card-fill` white 0.40 -> 0.55 (the `.glass-card` fold and row
hints). Glass fails went 165 -> 122, and every one left is the page header or a disabled control.

| theme | fail / 934 | glass (504) | liquid (316) | dialog (69) | fill (45) | off the liquid: header / disabled / other |
| --- | --- | --- | --- | --- | --- | --- |
| before th-01 (near-white text, white glass 0.08; 936 texts) | 829 | - | - | - | - | - |
| light standard | 190 | 122 (median 8.1) | 68 (median 5.4) | 0 | 0 | 109 / 13 / 0 |
| light high | 137 | 114 (median 12.7) | 23 (median 6.5) | 0 | 0 | 109 / 5 / 0 |
| dark standard | 470 | 153 (median 5.4) | 316 (median 2.6) | 0 | 1 | 55 / 9 / 90 |
| dark high | 376 | 60 (median 9.2) | 316 (median 2.6) | 0 | 0 | 53 / 5 / 2 |

Open fails:
- Page header (`header.frame`, clear blur, no tint): dark title on today's dark ink and amber
  bands of the liquid, 1.7-2.8 in light. Text on the liquid: th-02's lighter background, then th-05.
- Text straight on the liquid: light 68 (standard) / 23 (high); dark all 316, because today's
  liquid is the light one in every theme until th-02 paints the evening palette.
- Disabled controls at 0.6 (13 in light standard, primary 2.4-3.5, glass 3.3-4.1): th-05.
- Dark standard: `--text-dim` oklch(0.86) on dark cards 3.8-4.5 (90 texts, journal meta, me
  hints); dark high: one `#/design` label 4.28 and the composer "Body signals" pill 2.82. Tuned
  in th-04 once the dark liquid exists.

## Themes - th-02

2026-12-18, the light palettes of th-02 step 1 (light standard base oklch(0.96 0.02 85), fields
L 0.88; light high base 0.97, fields L 0.93), same method and views: 934 texts at 390x844, 436
at 1440x900. No palette tuning was needed: every text straight on the liquid passes with a wide
margin, so the field L/C and wander stay as step 1 set them. Run one crawl at a time: parallel
runs on the software renderer measured some frames before the liquid was painted (a light-high
run read 3-4 on the header and 109 fails, alone it reads 5).

| theme | width | fail / texts | glass | liquid | dialog | fill | off the liquid: header / disabled / other |
| --- | --- | --- | --- | --- | --- | --- | --- |
| light standard | 390 | 14 / 934 | 14 / 504 (median 14.7) | 0 / 316 (median 13.3, worst 8.3) | 0 / 69 | 0 / 45 | 1 / 13 / 0 |
| light standard | 1440 | 6 / 436 | 6 / 297 (median 14.7) | 0 / 102 (median 13.6, worst 8.7) | 0 / 18 | 0 / 19 | 0 / 6 / 0 |
| light high | 390 | 5 / 934 | 5 / 504 (median 18.5) | 0 / 316 (median 17.5, worst 10.6) | 0 / 69 | 0 / 45 | 1 / 4 / 0 |
| light high | 1440 | 0 / 436 | 0 / 297 (median 18.7) | 0 / 102 (median 17.8, worst 10.7) | 0 / 18 | 0 / 19 | 0 / 0 / 0 |

Against th-01 (190 / 137 fails at 390): the 109 page-header fails are gone, since the title now
sits on the cream liquid (ratio ~15), and so are the 68 / 23 texts straight on the liquid.

Open fails (input of th-05):
- Page header over scrolled content: `#/me` "FeelTuner" at scroll 2896, 2.31 (standard) / 2.14
  (high), the clear header blurs a dark element (rgb 99 99 116) of the page beneath it.
- Disabled primary buttons at 0.6: "Save to the journal" (`#/body`), "First question"
  (`#/talk`), "Park it" (`#/park`), "Not available" (`#/design`), 2.2-2.4 standard and
  2.4-2.6 high, under the 3:1 disabled target. The disabled glass buttons and chips read
  4.2-4.3 (counted as fails by the crawl's 4.5 bar, but above the 3:1 disabled target).
- Dark themes are not measured here (th-04).

## Themes - th-04

2026-12-18, dark standard, dark high and light high (light standard from th-02, unchanged), same
method and views. New: `bars.mjs <tag...> [--list]` judges the rows by `themes.md`'s targets for
their theme (standard 4.5 / 3 large, high 7 / 4.5 large, disabled labels at opacity 0.6: 3); the
crawl's own `fail` flag stays at the AA bar. `glass.mjs [WxH]` measures the dock and glass beads'
icons (3:1, 4.5:1 high, 3:1 disabled) and the focus ring's 2 px band (3:1) on `#/`, `#/settings`
and `#/journal` in all four themes.

Tuned (palette first, then the text token, as planned):
- Dark standard liquid: fields L 0.42 -> 0.36 (base unchanged at 0.2), field chroma to each
  hue's in-gamut maximum at L 0.33 (amber 0.066, apricot 0.075, peach 0.1, lemon 0.068, honey
  0.068). Still an evening liquid with visible colour (olive-amber to brown), not near-black.
- Dark `--text-dim` oklch(0.86) -> oklch(0.9 0.02 265), dark `--card-fill` 0.4 -> 0.5.
- Dark high and light high needed no change: denser glass in dark high (0.7 -> 0.78) moved
  nothing, because its last glass fails are covered by the dock or the header (below), so it
  was reverted.

| theme | width | fail / texts | median | worst | liquid fail / n (median) | glass fail / n (median) | header | disabled fail / n (worst) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dark standard (before) | 390 | 39 / 933 | 8.44 | 1.41 | 36 / 316 (5.73) | 2 / 332 (9.22) | 1 | 0 / 13 (3.20) |
| dark standard | 390 | 8 / 933 | 9.93 | 1.42 | 6 / 316 (7.07) | 1 / 332 (10.83) | 1 | 0 / 13 (3.10) |
| dark standard | 1440 | 6 / 442 | 11.43 | 3.54 | 6 / 102 (7.22) | 0 / 226 (11.96) | 0 | 0 / 6 (5.57) |
| dark high | 390 | 11 / 933 | 13.57 | 1.48 | 6 / 316 (9.87) | 3 / 332 (16.00) | 2 | 0 / 13 (3.06) |
| dark high | 1440 | 6 / 442 | 15.11 | 4.74 | 6 / 102 (10.43) | 0 / 226 (15.94) | 0 | 0 / 6 (6.30) |
| light high | 390 | 6 / 933 | 17.87 | 2.14 | 0 / 316 (17.53) | 1 / 332 (18.90) | 1 | 4 / 13 (2.42) |
| light high | 1440 | 0 / 442 | 18.22 | 5.15 | 0 / 102 (17.78) | 0 / 226 (18.75) | 0 | 0 / 6 (5.15) |
| light standard (th-02 rows) | 390 | 5 / 934 | 13.62 | 2.21 | 0 / 316 (13.25) | 0 / 335 (14.93) | 1 | 4 / 13 (2.21) |
| light standard (th-02 rows) | 1440 | 0 / 436 | 14.53 | 4.24 | 0 / 102 | 0 / 297 | 0 | 0 / 6 |

Beads and focus ring (`glass-390.txt`, worst of 15 icons / 9 rings per theme): icons light
standard 11.6, light high 14.7, dark standard 4.8, dark high 5.7; focus ring 3.75, 4.24, 4.94,
5.75. All pass. The nine family drops keep their tones (`--family-l/c` unchanged; the gfx test
"the families stay apart" passes).

No text on glass fails for a token: every one left is a surface (th-05's input).

Open fails per view:
- `#/journal/city` (dark standard, dark high, both widths): the six district labels, 13 px
  `--text` straight on the district colours of the city drawing (teal 42,143,116; amber
  169,122,43; rose 168,113,128), 3.3-3.9 standard, 4.7-5.0 high. Not a token: white tops out
  at about 4.4 on these colours, so they need a surface.
- `#/me` (all four themes, 390): the clear page header over scrolled content (1.4 dark, 2.1-2.3
  light), and in light high the "Nothing chosen" chip.on (6.85 of 7) scrolled under the dock
  bead row (y 740).
- `#/design` (dark high, 390): the header line at scroll 724 (6.2 of 7) over scrolled content,
  the "Words of appreciation" chip (6.2) and the 12 px "One feeling" caption (6.6), both
  scrolled under the dock bead row (y 762 and 786 of 844).
- Composer open (`overlay:composer-1`, both dark): the home "Body signals" pill under the
  composer's Misty bubble, 3.9 standard / 5.3 high. The crawl's centre-point occlusion check
  misses the bubble (a canvas), the pill is not visible to a person; on home it passes.
- Disabled primary at opacity 0.6 (light standard and light high): "Save to the journal"
  (`#/body`), "First question" (`#/talk`), "Park it" (`#/park`), "Not available" (`#/design`),
  2.2-2.6 of 3. The dark themes pass (3.1-6.3).

## Themes - th-05

2026-12-18, same method, all four themes at 390 and 1440. Changes: the clear page header gets a
75% tint of the page base, the city district labels sit on a glass pill, the disabled primary
button reads at opacity 0.78 (0.6 gave 2.2-2.6 of 3), the scroll thumb is the dim text colour
(full text colour on hover) with a page-base rim.

| theme | 390 fail / texts (worst) | 1440 fail / texts (worst) |
| --- | --- | --- |
| light standard | 0 / 933 (4.04) | 0 / 439 (4.24) |
| dark standard | 1 / 933 (4.41) | 0 / 442 (5.56) |
| dark high | 3 / 933 (5.25) | 0 / 442 (6.30) |
| light high | 1 / 933 (4.85) | 0 / 442 (5.15) |

The five left at 390 are not visible to a person (the crawl measures the pixel behind the
centre of a text that something else covers): the home "Body signals" pill under the Misty
bubble of the composer (dark standard 4.41, dark high 5.25), the design page "Words of
appreciation" and the 12 px "One feeling" caption scrolled under the dock bead row (dark high),
the me page "Nothing chosen" under the dock bead row (light high). Thumb contrast was set by
token (dim text on the page base), not measured by the crawl.
