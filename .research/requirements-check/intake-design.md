# Check: intake-design-20261217 (owner's verbatim request) vs the running app

Checked 2026-12-18 against the Vite dev server (headless Playwright at 390x844, some at 1440x900; scripts in `.playwright-mcp/verify-design/`). Code paths: `src/app/*.svelte`, `src/content/**`, `.specify/design-rules.md`.

## Missing or partial

- **MISSING (#27)** Fear "looking around" is not faster: `.mo-fear` is `mo-glance 9s` (`src/app/motion.css:38`), the slowest cycle of the five (joy 5, anger 4.6). It was 3.6 s before commit f10d212 and ds-03 planned about 1.2 s; the commit slowed it. The browser confirms 9s.
- **PARTIAL (#32)** The tone filter group has only Pleasant / Unpleasant; the owner's example had three (Pleasant / Ambiguous / Unpleasant). ds-09 left it out ("the model has no ambiguous valence chip"), yet the model has a `mixed` family.
- **PARTIAL (#35)** Family animations are inherited on the home, in the finder and in the journal (browser: sub-feelings carry `mo-joy` and so on). Composer drops (`[data-drop]`) have no CSS animation at all (all `animation-name: none`), so the owner's "everywhere" is not met there unless the WebGL layer does it (not visible in headless). `worry`, `stress` and `calm` have no parent in `model.json`, so they get no fear motion; that follows the tree.
- **CANNOT-JUDGE (#37)** Soap-bubble edge stretch toward the cursor: the code exists (`src/app/rim.ts`, `RIM_MAX` 0.12 of the radius, about 3 px on a 48 px bead). Boxes and transforms stay unchanged on hover (the "whole button does not move" half is DONE). No stretch was visible in headless WebGL screenshots (with and without swiftshader). The owner should judge this by hand on a real GPU.
- **Unrelated observation:** in headless Chromium the page *crashed* ("Page crashed") on `#/park` and when tapping the "Diary" tab in the composer (`#/new`). Not reproduced in a real browser and likely an environment issue; worth a manual check.

## Table

| # | Slovak quote | Verdict | Evidence |
|---|---|---|---|
| 1 | "poradila aj v osamelosti ako komunikovať" | DONE | Articles `keep-the-talk-going` and `reaching-out-when-lonely`; scenario `go_deeper_one_topic` (triggers: distant, longing, felt_overlooked, area friends); `open_questions_keep_talk`. Not exercised end to end for loneliness in the browser (the filter opens the composer). |
| 2 | "nekomunikovať plocho a dávať jednu tému za druhou, ale ... v jednej téme hlbšie" | DONE | `src/content/articles/keep-the-talk-going/{en,sk}.md` "Go deeper in one topic"; scenario `go_deeper_one_topic` step 1-3. |
| 3 | "nedávať odpovede áno nie ak nechcem komunikáciu ukončiť" | DONE | Same article, section "Do not close the door with yes or no" (sk: "Nezatváraj dvere slovom áno alebo nie"); scenario `open_questions_keep_talk`. |
| 4 | "ak sú takéto ďalšie tak app by to mala dokázať poradiť tiež" | DONE | Content-driven framework: scenarios + articles with activation rules; README "How to add a support scenario". |
| 5 | "zoznam komunikačných otázok v rôznych kategóriách" | DONE | 14 categories under `src/content/questions/`, 21-23 lines each in en and sk (14 sk files). |
| 6 | "v 'rodinnej hre' ... zobraziť náhodnú otázku členovi domácnosti" | DONE | Browser `#/talk`: Family game, pick a player, "For Me" plus a question, "Next question". |
| 7 | "alebo spoločnú otázku s partnerom na prebratie" | DONE | `QuestionGame.svelte:33-80`: Partner tab, hint "One question for the two of you to talk through". The tab shows only with the partner feature on (not visible in the default state; not exercised). |
| 8 | "nejaká nová sekcia na to?" | DONE | Route `#/talk` "Conversations", in the menu under CLOSE PEOPLE. |
| 9 | "Niektoré kategórie budú automaticky partnerské" | DONE | Front matter `partner: true` (e.g. `intimate/en.md`); README explains. |
| 10 | "niektoré kategórie budú zapínateľné v ladení" | DONE | `#/me` section "Conversation questions": a switch per category (Childhood, Dreams ...). |
| 11 | "radiť v istých životných situáciách - napr frustrácia z detí - spýta sa či si nechce o tom prečítať článok" | DONE | Browser: anger + area Kids gives the offer "Want to read about it? When kids push you to the edge - Read / Not now"; Read opens `#/articles/kids-frustration`. |
| 12 | "nejaká 'blogová časť'" | DONE | `#/articles` library with tag chips (4 articles, filter) and a menu entry "Articles". |
| 13 | "prepojená s tým že misty by na niektoré veci mohol používateľa upriamiť" | DONE | `ArticleOffer.svelte` (Misty offers after a log); `support-article` link in What now. |
| 14 | "nie len krátka rada, ale článok ... krátka rada bude obsahovať odporúčanie ... referencované nejakým kódom, článok tiež kód, automaticky odkaz" | DONE | Scenario field `article: <code>`; the article's `code:`; `[[article:code]]` links render as a link (browser: "How to keep a conversation going -> #/articles/keep-the-talk-going"). |
| 15 | "články ... samostatne jednoducho v každom jazyku pridávateľné (samostatné súbory v githube)" | DONE | `src/content/articles/<code>/<lang>.md`, glob loader `articles/index.ts`; README "How to add an article". |
| 16 | "Okolie a rodina sú veľmi podobné ... unifikovať" | DONE | The composer has one "People" kind (Feelings, Body, Partner, People, Day, Diary); no separate Family/Around kind. |
| 17 | "v prvom kroku či ide o rodinu prácu alebo niečo ďalšie" | DONE | Browser `#/new` People > "Who": Family, Work, School, Friends, Neighbours (own groups possible per ds-11). |
| 18 | "hierarchia osôb - mená kolegov 'pod' prácou a mená členov rodiny pod skupinou rodina" | DONE | Choosing "Work" shows "The whole group" and "+ Add person"; a person belongs to a group (`people-list.svelte.ts`). |
| 19 | "Panely na výber viacerých možností chcem krajšie (jazyk)" | DONE | `ChoicePanel` in the language picker (screenshot: sheet with a search pill and rows; same panel in the body place picker). |
| 20 | "hore bude vyhľadávanie, dole zoznam" | DONE | Language panel: "Find a language" pill on top, list below. |
| 21 | "na začiatku preferované možnosti, potom abecedne (v abecedných znova aj preferované)" | DONE | Sections SUGGESTED (Automatically, English) then ALL (English, Slovencina) in alphabetical order, with the preferred one repeated. |
| 22 | "potvrdenie klikom alebo ... klikom + krúžok potvrdenia na pravej strane pri možnosti" | DONE | Language: one tap confirms. Body place picker (`ring` mode): the tapped row turns white with a check ring at its right end. |
| 23 | "Pri otvorení klávesnice na mobile sa musí ten panel skrátiť" | DONE | Code follows `visualViewport` (`ChoicePanel.svelte:127,285`). At a 390x440 viewport the panel is 440 px high, with the search and rows visible. A real keyboard was not tested. |
| 24 | "Funkcionalitu kde sa klikne na pozadie a zobrazí sa 'kvapka' nechcem nikde" | DONE | Taps on empty space on #/, #/journal, #/new, #/settings, #/help, #/me: no new drop appears (screenshots; Pond removed in ds-02). |
| 25 | "#/journal dokonca zostali aj presúvateľné kvapky" | DONE | `#/journal` empty and with entries: only the Misty bead is `.drop`; no draggable ghosts. |
| 26 | "V nastaveniach sú tlačidlá na footeri v popredí ... samostatný 'footer riadok' a stránka sa má 'pod nimi strácať'" | DONE | `Dock.svelte:368` `.band`: blurred glass band with a mask fade under the bead row. Screenshot of a scrolled `#/settings`: the content blurs away behind the row. |
| 27 | "Strach nech má rýchlejšiu animáciu 'pozerania' okolo" | MISSING | `motion.css:38` `mo-glance 9s` (3.6 s before f10d212); browser: fear 9s, joy 5s, anger 4.6s. Fear is now the slowest. See above. |
| 28 | "V domovskej obrazovke nechcem 'Iný pocit alebo záznam'" | DONE | Home text has no such line; no `home.other` key. |
| 29 | "pod to biele Telesné prejavy" | DONE | Home: button "Body signals" (sk "Telesné prejavy", `HomeDrops.svelte:78`), opens `#/body`. It is the standard glass pill (fill white 0.09, light text), not solid white. Taste: CANNOT-JUDGE whether "biele" meant solid white. |
| 30 | "Filter pocitov nefunguje ... všetko zmizne" | DONE | Home filter: "Unpleasant" gives "7 of 12 feelings fit", Tense 3 of 12, Past 0 of 12 with "Clear". The drops stay (dimmed), nothing vanishes. |
| 31 | "skupiny filtrov zoskupené v štýle aplikácie - prepojeným preliatím tabletiek" | DONE | `ChipGroup`: each group sits on one joined glass band (screenshot). |
| 32 | "Príjemné Nejednoznačné Nepríjemné je skupina" | PARTIAL | Only two chips (Pleasant / Unpleasant); no "Ambiguous". |
| 33 | "má poradiť že ak pociťuješ viac vecí naraz tak sa sústreď na pomenovanie jedného pocitu a potom ten ďalší" | DONE | Hint under the tone group: "Feeling several things? Name one first, then the next." |
| 34 | "ponúkať všeobecné pocity dole a čím jemnejšie odtiene tak tým vyššie" | DONE | Finder: finer shades (Loneliness, Pride, Gratitude) above the nine general ones; composer: finer concepts shown above the chosen family. |
| 35 | "radosť, strach, hnev a tie 'pod nimi' ... všade kde sa zobrazujú prevziať ich animácie" | PARTIAL | Home, finder and journal yes (sub-feelings carry `mo-joy`/`mo-sadness`/...). Composer drops: no animation. See above. |
| 36 | "Hover animácia ... nie je ok, tie 'tlačidlá' sa nemajú celé hýbať" | DONE | Hover over a feeling drop and the Menu bead: box and transform unchanged (`none`). `design-rules.md` "Nothing moves the layout". |
| 37 | "okraje sa majú 'naťahovať' smerom ku kurzoru ... ako mydlová bublina" | CANNOT-JUDGE | `rim.ts` implements a spring bulge toward the pointer, up to 12 % of the radius; no visible stretch in headless screenshots at 14-30 px from the bead. |
| 38 | "Celá sekcia 'Telo' ... zobraziť [body-marker]" | DONE | `#/body`: front and back figure (as in `ideas/body-marker`), "Places 0 of 8". |
| 39 | "klikaním vybrať miesta a priradiť pocit so sliderom" | DONE | Tap on the forehead opens a sheet: Strength slider, sensations (aching ... warm) and "FEELING" (a long feeling list), search. |
| 40 | "slider ... pre energiu, kvalitu a dobu spánku" | DONE | Sliders Energy, Sleep quality (1-5), Sleep (0-12 h, step 0.5); keyboard: 2 presses gave 2/2/0.5 h. |
| 41 | "zaznamenanie stavu a poznámku" | DONE | State chips (Tired, Hungry ... Need closeness) and a Note textarea. |
| 42 | "toto má vytvoriť záznam telesného prejavu v denníku" | DONE | "Save to the journal" gave a "Body ... energy 2/5 · slept 0.5 h · sleep 2/5" entry in `#/journal`. |
| 43 | "vieš to dať na jednu peknú a prehľadnú stránku?" | DONE | One page `#/body`, scrollable, screenshot full page. |
| 44 | "navrhnúť aplikácii 'univerzálny' dizajn manuál s komponentami" | DONE | `.specify/design-rules.md` plus a live catalogue `#/design` (bead, drop, button, chip, tabs, choice, scale, input, toggle, card, sheet, frame, toast). |
| 45 | "vhodný slider, vhodný combobox, vhodný 'selector rozsahu'" | DONE | `Scale.svelte` (value track), `ChoicePanel` (combobox), tabs / ChipGroup; entries in `#/design`. |
| 46 | "guličky od najmenšej po najväčšiu ... pri vybratí sa posúvajú, lebo sa zobrazí malé X - nie je to ok" | DONE | People record "Air": four tracks with dots; setting Warmth to 2 left all four tracks' x/y/width/height identical. `DropScale` rejected in the manual. |
| 47 | "Teplo (čo to presne je?), Napätie, Byť vypočutý, Spravodlivosť" | DONE | Names and hints: "Warmth - how close and kind it is between us", sk "Vrúcnosť - ako blízko a láskavo je medzi nami", `atmosphere.*.hint`. |
| 48 | "Hodnotenie pre deň je zasa iného typu" | DONE | `#/new` Day: the same track with 10 steps and digits 0-9 (`design-rules.md` "Value track: slider, scale and day rating"). |
| 49 | "drobné dizajnové chyby, nájdi ich a oprav" | DONE | Audits ds-16..21 and design-fix-1..6 are done and queued. Spot check: no stray underlines, no misalignment on 16 routes at 390 and on 1440. |
| 50 | "#/journal Zápisy Štatistiky Mesto sú podčiarknuté" | DONE | Tabs (Entries, Patterns, City): `text-decoration: none`, pill look. Computed style over all text elements on 16 routes: no underline outside prose (article links only). |
| 51 | "celá šírka stránky nie je totožná so šírkou hlavičky (gulička späť vľavo nie je zarovnaná ...)" | DONE | 15 routes at 390: back bead x=16, content min-left 16, max-right 374. 1440: 298 and 298 (compass, design, collection). |
| 52 | "naplánovať viacero ... dizajnérskych plánov ... 5-8" | DONE | ds-16 to ds-21 (6 audits) and design-fix-1 to 6 (+2b). |
| 53 | "každý plán vytvorí plán zaradený 'za aktuálny' ... vylepší manuál ... oprava všetkého čo už princíp dodržiava" | DONE | design-fix-N plans exist per audit (ds-16 text: "queue it in QUEUE.md directly after this plan"). |
| 54 | "artifacty (alebo aspoň jeden reťazový) ... aby som si ich po dobehu plánov mohol pozrieť" | DONE | One chained artifact "FeelTuner design" exists (get_artifact confirmed; URL in `design-rules.md:412` and `Design artifact:` headers of 8 plans). Its sections were not opened. |
| 55 | "readme je neaktuálne, chcel by som tam informáciu ako pridávať ďalší 'scenár pomoci'" | DONE | `README.md` "How to add a support scenario" (lines 37-71). |
| 56 | "'blogový článok' ... označený kedy sa má 'aktivovať' alebo kľúčové slová" | DONE | `README.md` "How to add an article": front matter `activation` with concepts, families, districts, areas, kinds, scenarios, keywords. Also "How to add conversation questions". |
| 57 | "keď kliknem na Mistyho nech to vyvolá v url niečo ako /new" | DONE | Browser: Misty gives `#/new`. |
| 58 | "(a tiež by to malo mať typ hlavičky rovnaký ...)" | DONE | `#/new` header: back bead + "FeelTuner - New entry" in the same row as other pages. |
| 59 | "nejaký nadpis a štýl podobný ako ostatné stránky" | DONE | Title "New entry" (per kind: Body, People, Day ...), the same page frame (screenshot). |
