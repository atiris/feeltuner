# Requirements check: intake-ui-20261217 (owner's two requests, Slovak)

Checked 2026-12-18 against the dev server (headless Playwright, 390x844 and 1440x900, locales en-US and sk-SK; scripts in `.playwright-mcp/verify-ui/`). Contrast = computed text colour vs. the rendered background under the text (text hidden, pixels averaged).

## Missing or partial

- 6 "Zmeniť jazyk" on Misty's card is an icon-only bead (aria-label only), not a labelled button.
- 22 AI card: "Toto rozhodnutie môžeš kedykoľvek zmeniť..." sits below the buttons; the owner put it before the buttons.
- 35 Content scrolls under the header (fade) and visibly behind the dock row; not strictly "only between header and dock".
- 38 Profile chooser header reads "FeelTuner – Ja - Chceš zmeniť profil?" (context is not the profile name; 390 px: cut with an ellipsis).
- 39 Header size is not constant: home 19.1 px vs 22.6 px on other routes at 390 px (same at 1440).
- 41/42 Hover: only dock beads, menu bead and the five feeling drops react, and only with scale about 1.005 plus a shine shift (almost invisible); `.btn`/chips/pills do not react at all. `.specify/liquid-interaction.md` (soap-bubble hover) says "other buttons stay still" and attributes it to the owner, but the owner's verbatim text asks for every button.
- 49 Settings text contrast still weak: headings 2.8-3.0, hints and labels 2.5-3.3 (WCAG AA wants 4.5). The "Vzhľad a ovládanie" heading no longer exists.
- 62 Help search: text contrast 2.96, placeholder "Hľadať v pomocníkovi" is pale on pale gold; still hard to read.

Extra defect noticed (not an owner request): the profile colour swatches in Me have aria-labels that are raw keys (`concept.threat.label`, `concept.loss.label`, ...), only "Pokoj" is a real word.

## Table

| # | Slovak quote | verdict | evidence |
|---|---|---|---|
| 1 | "Misty sa bude skladať z kvapiek ktoré majú rôzne farby emócií" | DONE | `misty-arrival.ts` (8-12 drops, FAMILIES colours); screenshot ~1.2 s shows several coloured drops (orange, green, violet) |
| 2 | "jemne vlnovitým pohybom z náhodných miest sa budú spájať ku gravitačne najväčšej kvapke ale súčasne budú smerovať do stredu" | DONE | `misty-arrival.ts`: WAVE_PX/WAVE_HZ sideways wave, random spots, `pullPoint` blends largest drop and centre (`centerWeight`); frames show drops merging in blobs |
| 3 | "ak sa spoja dve rôzne farby ... mohli by sa aj farebne zmiešať (ale nech nestrácajú sýtosť...)" | DONE | `field.ts` OKLab mix; mid-frame blobs show swirled mixed colours. Taste: the final Misty is pale/glassy (CANNOT-JUDGE saturation) |
| 4 | "v strede sa všetky tie emócie spoja do priehľadného Mistyho ktorý sa predstaví" | DONE | Frames 2.5 s/3.5 s: clear glass drop in the centre, bubble "Hi, I am Misty..." / "Ahoj, ja som Misty..." |
| 5 | "umožní zmeniť aj jazyk ktorý si od toho momentu zapamätá ... Môžeme sa rozprávať v slovenčine?" | DONE | sk: "Môžeme sa rozprávať po slovensky?"; after picking Slovenčina and reload `<html lang=sk>`, wizard in Slovak |
| 6 | "tlačidlá Zmeniť jazyk" | PARTIAL | `MistyIntro.svelte`: icon-only GlassBead, label only as aria-label "Zmeniť jazyk / Change language"; no visible text |
| 7 | "panel na zmenu jazyka ktorý už niekde využívame - použi ten istý" | DONE | opens `ChoicePanel` titled "Language"/"Jazyk" with Suggested/All, same as Settings |
| 8 | "vpravo Pokračovať" | DONE | Continue at x 241-357, language bead at x 33-81 (390 px) |
| 9 | "(na tom paneli, nechcem pokračovať a späť dole)" | DONE | language panel has only a Close button; no Continue/Back at the bottom (reading of the sentence is ambiguous) |
| 10 | "Z karty Ahoj, kto si? sa nesmie dať vrátiť späť" | DONE | who step button list: Skip, Misty, mode choices, confirm name, restore buttons; no Back |
| 11 | "nemá tam zmysel ani tlačidlo ďalej" | DONE | no Next/Continue on the who card; no bottom row |
| 12 | "potvrdzuje sa na inpute" | DONE | typed name + Enter moves to the AI step (stubbed browser AI) / finishes; confirm bead inside the input pill |
| 13 | "Okrem Obnoviť zo servera nech tam je aj Obnoviť zo súboru" | DONE | sk who card shows "Obnoviť zo servera" and "Obnoviť zo súboru" (file picker) |
| 14 | "Karta Obnoviť zo servera má dvojitý rám a pôsobí hrubo ... jemne ju redizajnuj" | DONE | one card border only (screenshot `fr-relay2.png`), fields with thin pill borders, divider instead of nested box; look is taste |
| 15 | "zmeň na Pripojiť sa na server a obnoviť údaje" | DONE | card title "PRIPOJIŤ SA NA SERVER A OBNOVIŤ ÚDAJE" (en: Connect to the server and restore) |
| 16 | "najprv bude Prihlasovacie meno a Heslo a pod tým prepínač Vlastný server (Adresa servera nebude vidno kým sa to neprepne)" | DONE | before toggle only text + password inputs; toggle row "Vlastný server"; url input appears only after the toggle |
| 17 | "pri zobrazení tam bude api.feeltuner.com" | DONE | url input value `api.feeltuner.com` after toggle |
| 18 | "Na karte Môžem sa naučiť pomáhať? bude len Môžem premýšľať čo ti poradím?" | DONE | AI card title "Môžem premýšľať, čo ti poradím?" (AI step reached with a stubbed `LanguageModel`; real headless Chromium offers none, so the step is otherwise skipped) |
| 19 | "s vysvetlením Že stiahne malý AI model lokálne alebo že Tvoj prehliadač má vstavaný malý ai model" | DONE | browser runtime: "Tvoj prehliadač má vstavaný malý AI model."; local: "Stiahnem si malý AI model ({name}, {mb} MB)..." (sk.json 2785-2786) |
| 20 | ""Ak mi to povolíš, tak toto zariadenie bude spracúvať pocity ... aby si sa cítil lepšie."" | DONE | `firstrun.ai.how` shown (wording "...bude vedieť navrhnúť, čo s nimi robiť, aby si sa cítil lepšie", dropped "tak") |
| 21 | ""Všetky pocity ale zostávajú tvoje, nič čo napíšeš, neopustí toto zariadenie."" | DONE | `firstrun.ai.private` text matches |
| 22 | "a pod tým Toto rozhodnutie môžeš kedykoľvek zmeniť v Nastaveniach. Tlačidlá: ..." | PARTIAL | text present, but rendered after the buttons (order: texts, buttons, note) |
| 23 | "Tlačidlá: Povoliť alebo Nepremýšľať a neradiť" | DONE | buttons "Povoliť", "Nepremýšľať a neradiť" |
| 24 | "Slovo Preskočiť v tomto wizarde nech nie je podčiarknuté" | DONE | computed `text-decoration-line: none` on Skip on every step |
| 25 | "Kvapky ktoré sa jemne pohybujú po pozadí zruš" | DONE | no `Pond` in `FirstRun.svelte`; screenshots of who/relay steps show no drops |
| 26 | "Úvodná stránka ... nie je centrovaná" | DONE | 390: drops block centred, dock symmetric (Misty centre x 195); 1440: drops centred on 720, dock centred |
| 27 | "tlačidlá dole sú príliš blízko pri sebe (mali by reagovať na šírku ... maximum 1.8x väčšie medzery" | DONE | measured gap 14 px at 390, 18 px at 600, 25.2 px (=14x1.8) from 900 up to 1440 (`dock-math.ts` `beadSpread`) |
| 28 | "na úzkom mobile užšie - asi ako teraz" | DONE | 14 px at 390 px |
| 29 | "Misty je príliš veľký - zmenšiť asi na 80%" | DONE | `drop-params.ts` radius 50 to 40 (64 to 50 on the large tier); Misty is 80 px wide at 390 |
| 30 | "Úvodná stránka bude kompaktnejšia - hore FeelTuner - Ako sa cítiš? bez nejakých dalších textov" | DONE | header "FeelTuner – Ako sa cítiš?"; main only has the feeling drops and the "Telesné prejavy" pill |
| 31 | "a možnosť vybrať základný pocit" | DONE | Radosť, Smútok, Strach, Hnev, Znechutenie |
| 32 | "Dolné menu: hľadať, filter, misty, nápoveda a menu majú takto zostať na každej stránke" | DONE | same bead x positions (31, 93, Misty 151, 249, 311) on home, settings, me, profiles, help, journal, people, articles; only #/sandbox swaps in its own action row |
| 33 | "znovupoužívaj ich, nevytváraj ich polohy na každej stránke samostatne" | DONE | one `Dock` in `App.svelte`, positions identical on all routes |
| 34 | "(aj v nastaveniach ...)" | DONE | settings has the full dock (screenshot `settings-top.png`) |
| 35 | "obsah sa zobrazuje len medzi nadpisom a dolným riadkom na každej stránke rovnako" | PARTIAL | header frame masks/blur; but scrolled content shows behind the dock beads (`settings-scrolled.png`, "Dizajnový manuál" button under the dock) |
| 36 | "Nadpis ... návratová bublinka alebo ikona webu ak som na domovskej obrazovke - vlnky v štýle ostatných tlačidiel" | DONE | home: glass bead with the logo wave (`site-mark`); other routes: back bead (`home-link`) |
| 37 | "domovskej FeelTuner - Ako sa cítiš? pri nastaveniach zasa FeelTuner - Nastavenia" | DONE | h1 texts "FeelTuner – Ako sa cítiš?", "FeelTuner – Nastavenia", "– Ja", "– Pomoc", "– Denník" |
| 38 | "pri profiloch: <Meno profilu> - Chceš zmeniť profil?" | PARTIAL | h1 "FeelTuner – Ja - Chceš zmeniť profil?" (extra "FeelTuner", mixed dashes), truncated with "…" at 390 |
| 39 | "toto má zostať konštantného dizajnu všade (veľkosť a umiestnenie a písmo)" | PARTIAL | same font/position everywhere, but home is 19.11 px vs 22.62 px elsewhere at 390 (`h1.greeting` clamp) |
| 40 | "súčasné písmo feeltuner je meh, nevýrazné, nudné" | DONE | header uses self-hosted Bricolage Grotesque Variable 600 (`@fontsource-variable`, loaded in the page); whether it is "characterful enough" is taste |
| 41 | "keď prejdem myšou pri nich, tak sa jemne zdeformujú smerom k myši a prichytia sa a keď myš odchádza tak sa púšťajú" | PARTIAL | `rim.ts`: near a drop/bead `style.scale` 1.005/1.004 + shine shift, released back to none; no visible deformation toward the pointer or "catching" (spec changed to soap-bubble) |
| 42 | "takto bude reagovať aj každá emócia aj každé tlačidlo" | PARTIAL | feeling drops and the 4 dock beads/menu react; `.btn` ("Telesné prejavy"), chips, pills: no change at all |
| 43 | "daj do toho náhodnosť nech to všade nevyzerá rovnako" | DONE | per-element params (`paramsFor`): scale 1.0051 vs 1.0026 vs 1.0057 on three drops |
| 44 | "Kvalita tekutiny ... nech je vždy automatická - nechcem aby sa to dalo prispôsobovať" | DONE | no quality control in settings (full expanded dump); tier auto-detected in `stage.svelte.ts` |
| 45 | "Reaguj na naklonenie ... ak je to možné tak reaguje na naklonenie" | DONE | no setting; `tilt.svelte.ts` starts from `CanvasLayer` automatically (sensor or pointer, off on reduced motion) |
| 46 | "Detský režim sa prepína na profile a nie v nastaveniach" | DONE | no kids toggle in settings; Dospelák/Dieťa pills in Me > Upraviť profil and on `#/profiles`; switching to Dieťa changed home to the kids set |
| 47 | "Pokojný pohyb (premenuj na Menej pohybov)" | DONE | settings toggle "Menej pohybov" |
| 48 | "Jazyk, Menej pohybov a Jemný tón daj do jednej sekcie" | DONE | one card "Jazyk a pohyb" holds Jazyk, Menej pohybov, Jemný tón |
| 49 | "text Vzhľad a ovládanie je takmer nečitateľné - má príšerný kontrast" | PARTIAL | that heading is gone, but measured contrast in Settings is 2.5-3.3 (headings 2.8-3.0, hints/labels 2.5-3.3) on the gold backdrop |
| 50 | "Celé tieto nastavenia je potrebné vylepšiť" | CANNOT-JUDGE | restructured into 4 folds + about; looks cleaner but contrast remains low (see 49) |
| 51 | "#/me by vyžadovala jemný redizajn" | CANNOT-JUDGE | glass fold cards with icons and chevrons; taste |
| 52 | "nevidím čo je otvorené a čo nie" | DONE | chevron points down when closed and up when open (`me-closed.png`, `me-profile-open.png`) |
| 53 | "niektoré ikony sú totožné" | DONE | six different icon paths in the six summaries |
| 54 | "pri zatvorených paneloch nie sú okraje hore - dole totožné" | DONE | every closed panel: 56 px, 4 px above and 4 px below the summary |
| 55 | "tu by mala byť možnosť prepnutia režimu na detský/dospelácky" | DONE | Dospelák/Dieťa pills inside Me > Upraviť profil |
| 56 | "premenovať je zbytočne tlačidlo" | DONE | no rename button; the name is a plain input ("Zobrazí sa ako") |
| 57 | "formulár by mal byť vždy otvorený na písanie ak je treba" | DONE | name input visible at once when the panel opens (the panel itself is a fold) |
| 58 | "gulička mojej farby profilu by mala byť farba nastaviteľná" | DONE | 8 colour swatches; clicking one changed the dot hue 200 to 330 |
| 59 | "nastavenie pinu je príliš blízko pri mene" | DONE | name input top y=275, "Nastaviť PIN" y=500 (390 px) |
| 60 | "To že profil prepnem dlhým stlačením Mistyho nie je pravda, ani to tak nechcem.. bude sa prepínať v menu" | DONE | 1.5 s press on Misty only opens the composer (`#/new`), no switcher; menu header has "Zmeniť profil" |
| 61 | "Iný režim a režim hosťa by mal byť vo výber profilov - samostatnej stránke, kde sa dostanem klikom na Zmeniť profil pod mojim menom v menu" | DONE | menu "Zmeniť profil" to `#/profiles`: sections REŽIM (Dospelák/Dieťa), REŽIM HOSŤA (needs a PIN first), "Pridať človeka"; settings and Me no longer start guest mode |
| 62 | "Pomoc - input na hľadať v pomocníkovi je príliš nečitateľný" | PARTIAL | input text contrast 2.96; placeholder pale on pale gold (`route-help.png`) |

Counts: DONE 51, PARTIAL 9 (6, 22, 35, 38, 39, 41, 42, 49, 62), MISSING 0, SUPERSEDED 0, CANNOT-JUDGE 2 (50, 51).
