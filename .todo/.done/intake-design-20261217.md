# Intake - design manual, /design audits, communication, articles, people, body page (owner, 2026-12-17)

Not a plan and not queued. The next session (opus) reads `.specify/index.md`,
`wellbeing.md`, `home-and-records.md`, `design-rules.md`, `ai-support.md`,
`emotion-model.md`, `liquid-interaction.md`, turns this file into a series of small plans
(skill `todo-plan`), records WHAT and WHY in `.specify/`, queues the plans in the order
below, and moves this file to `.todo/.done/` with `## Done` naming the plans.
Nothing in the owner's text below may be dropped: each sentence lands in a plan, a spec
or, if deliberately left out, in `## Done` with the reason.

## The owner's request (verbatim, Slovak)

Zhodnoť či sa aplikácia neodkláňa od mojich požiadaviek čo som písal Prečítaj
.specify/wellbeing.md a .specify/home-and-records.md

Chcem aby aplikácia poradila aj v osamelosti ako komunikovať napr. ak zistí že sa
používateľ snaží komunikovať s niekým tak napr. môže dostať dobré rady.. ako napr.
nekomunikovať plocho a dávať jednu tému za druhou, ale skúsiť sa dostať v jednej téme
hlbšie a nedávať odpovede áno nie ak nechcem komunikáciu ukončiť a podobne.. toto bola
dobrá rada aspoň pre mňa, ak sú takéto ďalšie tak app by to mala dokázať poradiť tiež.

Keďže komunikácia je častý problém, mohla by mať zoznam komunikačných otázok v rôznych
kategóriách a dokázala by v "rodinnej hre" alebo s partnerom zobraziť náhodnú otázku
členovi domácnosti, alebo spoločnú otázku s partnerom na prebratie.. nejaká nová sekcia
na to? Niektoré kategórie budú automaticky partnerské a niektoré kategórie budú
zapínateľné v ladení.

Tiež by mohla radiť v istých životných situáciách - napr frustrácia z detí - spýta sa či
si nechce o tom prečítať článok a boli by tam nejaké rady a podobne.. Čiže asi niečo ako
"blogová časť" a bola by prepojená s tým že misty by na niektoré veci mohol používateľa
upriamiť. Čiže nie len krátka rada (tento koncept by tam už mal byť), ale článok na
preštudovanie (možno využiť koncept analýzy emócií a tá krátka rada bude obsahovať
odporúčanie na naštudovanie si niečoho - a to by mohlo byť referencované nejakým kódom a
daný článok by tiež mal kód a automaticky by sa z toho spravil odkaz.. tie články by
mali byť samostatne jednoducho v každom jazyku pridávateľné do aplikácie (samostatné
súbory v githube).

Okolie a rodina sú veľmi podobné.. asi by sa to dalo zjednotiť a vybrať v prvom kroku či
ide o rodinu prácu alebo niečo ďalšie a mohli by sme tam mať nejakú hierarchiu osôb - aby
som vedel vyrobiť mená kolegov "pod" prácou a mená členov rodiny pod skutinou rodina.

Panely na výber viacerých možností chcem krajšie (momentálne panel na výber jazyka je asi
najpriamejším zástupcom tejto skupiny) - hore bude vyhľadávanie, dole zoznam, na začiatku
preferované možnosti, potom abecedne (v abecedných možnostiach znova aj preferované),
potvrdenie klikom alebo v niektorých prípadoch klikom + objaví sa krúžok potvrdenia na
pravej strane pri možnosti a kliknutím na krúžok (aby nebolo potvrdenie niekde hlboko na
spodku). Pri otvorení klávesnice na mobile sa musí ten panel skrátiť tak aby bol
viditeľný bez urezania klávesnicou.

Funkcionalitu kde sa klikne na pozadie a zobrazí sa "kvapka" nechcem nikde (stále ju sem
tam nájdem). A tu: #/journal dokonca zostali aj presúvateľné kvapky

V nastaveniach sú tlačidlá na footeri v popredí okrem Mistyho - tlačidlá majú byť na
samostatnom "footer riadku" a stránka sa má "pod nimi strácať vzadu" - podobne ako je to
v headri kde je tlačidlo späť

Strach nech má rýchlejšiu animáciu "pozerania" okolo, zvyčajne je strach "rýchlejší".

V domovskej obrazovke nechcem "Iný pocit alebo záznam" ale pridaj pod to biele Telesné
prejavy,

Filter pocitov nefunguje - keď na neho kliknem a zobrazí sa filter tak po kliku na filter
všetko zmizne. A očakával by som skupiny filtrov zoskupené v štýle aplikácie - teda
nejakým prepojeným preliatím tých tabletiek alebo niečím takým (nech je vidno že je to
skupina, napr. Príjemné Nejednoznačné Nepríjemné je skupina a má to poradiť že ak
pociťuješ viac vecí naraz tak sa sústreď na pomenovanie jedného pocitu a potom ten
ďalší) a ideálne by bolo ponúkať všeobecné pocity dole a čím jemnejšie odtiene tak tým
vyššie. Tiež veci ako radost, strach, hnev a tie ktoré sú "pod nimi" v hierarchii by mali
všade kde sa zobrazujú prevziať ich animácie.

Hover animácia nad emóciami a tlačidlami vo footri pri mistym nie je ok, tie "tlačidlá"
sa nemajú celé hýbať, ale ich okraje sa majú "naťahovať" smerom ku kurzoru keď je blízko
a oddeľovať sa od neho ako keď mám mydlovú bublinu a mydlový prst a odťahujem ho.

/design Celá sekcia "Telo" je zle navrhnutá.. toto sa má zobraziť
d:\personalspace\FeelTuner\ideas\body-marker\ a dovoliť klikaním vybrať miesta a priradiť
pocit so sliderom alebo niečím iným jednoduchým pre energiu, kvalitu a dobu spánku a
zaznamenanie stavu a poznámku - toto má vytvoriť záznam telesného prejavu v denníku ..
vieš to dať na jednu peknú a prehľadnú stránku?
A je treba navrhnúť aplikácii "univerzálny" dizajn manuál s komponentami.. napr. vhodný
slider, vhodný combobox, vhodný "selector rozsahu" - momentálne sú to guličky od
najmenšej po najväčšiu Teplo (čo to presne je?), Napätie, Byť vypočutý, Spravodlivosť -
pričom pri vybratí sa posúvajú, lebo sa zobrazí ešte malé X - nie je to ok. Hodnotenie
pre deň je zasa iného typu.

/design v aplikácii sú rôzne drobné dizajnové chyby, nájdi ich a oprav. Všimol som si
napr. tu #/journal Zápisy Štatistiky Mesto sú podčiarknuté, celá šírka stránky nie je
totožná so šírkou hlavičky (gulička späť vľavo nie je zarovnaná s okrajmoc tlačidla
Zápisy alebo panelmi a textami).

[About the queue:] potreboval by som naplánovať viacero takýchto dizajnérskych plánov
ktorých účelom bude skontrolovať a stabilizovať jednotnosť / dizajn manuál celej
aplikácie a potom jednotlivých stránok po skupinách a vždy o trochu vylepšiť dizajn
aplikácie.. čiže plán ktorý skontroluje a optimalizuje celú aplikáciu a jej dizajn manuál
a cieľom je navrhnúť zlepšenia a plán na implementáciu ktorý by sa mal toho držať, ten sa
zaradí za aktuálny krok a zbehne hneď na to, následne sa vykoná ďalší /design prompt
ktorý už pozerá na zhodu konkrétnej oblasti aplikácie s dizajn manuálom a snaží sa ho
vylepšiť - znova vyrába plán ktorý zaradí "za aktuálny" a ak zistí že treba opraviť
stránku podľa dizajn manuálu tak to tam uvádza, ak zhodnotí že treba opraviť dizajn
manuál tak ho vylepší a do plánu zapíše opravu všetkého čo už tento princíp dodržiava a
má byť opravené (nie veci ktoré sa ešte nekontrolovali) a takto rad za radom (asi 5-8
/design plánov ktoré vytvoria minimálne taký počet opravných sessions)

Ja by som chcel aby tie artifacty (alebo aspoň jeden reťazový ak sú nádväzné) vznikali
aby som si ich po dobehu plánov mohol pozrieť. [...] sprav plány tak aby pokrývali všetko
nad čím som uvažoval. Plus readme je neaktuálne, chcel by som tam informáciu ako pridávať
ďalší "scenár pomoci" či ako sa to volá a potom aj niečo ako "blogový článok" - asi
jednoduchý markdown ale musí byť označený kedy sa má "aktivovať" alebo nejaké kľúčové
slová a podobne aby sa dal vo vhodný moment ponúknuť. Sprav to tak aby neuniklo nič čo
som zamýšľal a pekne sa to rozvinulo do aplikácie. A ešte mi napadlo že keď kliknem na
Mistyho nech to vyvolá v url niečo ako /new (a tiež by to malo mať typ hlavičky rovnaký a
nejaký nadpis a štýl podobný ako ostatné stránky)

## Decisions already taken (with the owner, 2026-12-17)

- **`/design` is a built-in Claude Code skill** (`design`; Claude Design moved into
  Claude after claude.ai/design closed 2026-12-14). It designs on a canvas as a Design
  artifact on claude.ai through the `claude-artifacts` MCP. A queue session cannot type
  the slash command, but can invoke it: a design step starts with "First invoke the
  Skill tool with skill `design`" - no runner change. The plans tag such steps `[opus]`.
- **Artifacts are wanted.** Each /design plan publishes or updates its artifact so the
  owner can review after the queue ran. Prefer **one chained Design artifact** (one
  slug, a new version per design plan, a page/section per area); the first design plan
  creates it and records its slug and URL in `.specify/design-rules.md` (`## Design
  artifact`); later plans republish it (read it first, `base_version` from
  `get_artifact`). The repository stays the source of truth: `design-rules.md` and the
  fix plans hold every decision; the artifact shows them. The owner's choice between
  variants is not awaited: the design plan picks one, implements it, and shows the
  rejected variants in the artifact next to it.
- **Order of the series** (queue top to bottom):
  1. Spec audit (opus): app vs `wellbeing.md` and `home-and-records.md`; deviations
     become fix plans or backlog lines; the new features below get WHAT/WHY in
     `.specify/` (communication help, question game, articles, unified people circle,
     body page, `#/new`). Also check `.todo/BACKLOG.md` P1/P2 UI lines that the plans
     below will touch and fold them in.
  2. Quick fixes (sonnet, small, can share one or two plans): feelings filter empties
     everything after a chip tap (also backlog `e2e/filter-search.spec.ts` line);
     remove every tap-on-background drop (field/pond tap spawning) and the draggable
     drops in `#/journal`; settings and every page: the bottom bead row on its own
     opaque footer band, content scrolling and fading under it like under the header
     (also backlog "Misty under the content while scrolling"); fear glance faster;
     home: drop "Iný pocit alebo záznam", add a white "Telesné prejavy" under the
     drops (opens the body page from item 5); `#/journal` tabs not underlined, page
     content width and left edge aligned with the header bead.
  3. `#/new`: tapping Misty opens route `#/new` (the composer as a page): the same page
     frame (header `FeelTuner – <title>`, back bead), title per record type; Back and
     browser back close it; `N` shortcut goes there.
  4. Design manual (opus + `design` skill, creates the chained artifact): rewrite
     `design-rules.md` into a universal component manual and add a live catalogue
     route (lab or `#/design`): choice panel (combobox), slider, range/scale selector,
     day rating, chips/filter groups, buttons, sheets, footer band. Then one plan per
     component family: (a) choice panel - search on top, list below, preferred first
     then alphabetical (preferred repeated there), confirm by tap, or tap + a confirm
     ring on the right of that row; shortens above the mobile keyboard
     (`visualViewport`); replaces the language panel and every multi-choice list;
     (b) slider + scale selector + day rating as one family: no growing balls, no
     layout shift from a clear "x", "Teplo" renamed or explained (family atmosphere
     scales), day rating aligned with them; (c) soap-bubble hover [opus]: drops and
     row beads do not move as a whole, their rim stretches toward a near pointer and
     snaps back when it leaves (SVG/shader rim deformation; touch has none); replaces
     the current magnetic lean (`src/app/magnetic.ts`); (d) filter groups: chips of
     one group visually poured together (pleasant / ambiguous / unpleasant ...), a
     hint "if you feel several things, name one first, then the next", general
     feelings at the bottom, finer shades higher; family animations (joy hop, fear
     glance, ...) inherited by every concept under the family wherever a drop shows.
  5. Body page (opus + `design` skill, artifact section): one clear page from
     `D:/personalspace/FeelTuner/ideas/body-marker/` (outside the repo: copy the chosen
     figure into `src/` assets; the root `index.html` there is the latest of v01-v04):
     tap places marks, each mark gets a feeling/sensation; simple controls (the manual's
     slider) for energy, sleep quality and sleep hours, a state and a note; saving
     creates a `body` record in the journal. Replaces today's body section.
  6. People circle: `family` and `around` become one record type; the first step picks
     the group (family, work, school, friends, ... and own groups), people live under
     their group (a hierarchy: colleagues under work, members under family). Alpha: DB
     version bump, no migration (AGENTS.md).
  7. Articles ("blog"): one markdown file per article and language,
     `src/content/articles/<code>/<lang>.md` with front matter (code, title, tags,
     activation: concepts/families/districts/life areas/keywords/scenario ids); a
     library route; a scenario or advice text references an article by code
     (`[[article:<code>]]` or a field in the scenario file) and becomes a link; Misty
     offers an article when its activation matches ("Chceš si o tom prečítať?"), first
     articles e.g. frustration with kids, communication; texts native in en and sk.
  8. Communication help: scenarios/articles for talking with people (go deeper in one
     topic instead of hopping topics, open questions instead of yes/no when I want the
     talk to go on, ...; research-based, more of them), triggered when records show
     communication with someone (partner/people records, loneliness, felt unheard).
  9. Question game: a new section with communication questions in categories; a
     random question for one household member ("family game") or a shared question for
     the partner pair; some categories are partner-only automatically, others switched
     on in Fine-tuning; questions as content files per language like articles.
  10. README rewrite: what the app is now, plus "How to add a support scenario" (file,
      schema, fixtures, locale keys, `npm test`) and "How to add an article" (file
      path, front matter, activation, language files).
  11. Design audit chain: 6 plans written and queued **now** (not chain-generated),
      one area each, all `[opus]` + `design` skill, barriers (browser): (1) whole app vs
      manual, (2) home + Misty + `#/new`, (3) journal + stats + city, (4) body, people,
      partner, day records, (5) settings, profile, menu, help, (6) articles, question
      game, park, compass, collection. Each: walks the area with Playwright at 390x844
      and 1440x900, compares with `design-rules.md`, fixes the page or improves the
      manual; when the manual changes, its fix plan also lists the already audited
      areas that must follow (never unaudited ones); writes one fix plan
      `design-fix-<n>.md` queued right after itself; updates the chained artifact.
- Model per step: design/manual/audits/hover/spec audit `[opus]`; the rest sonnet.
- All plans are barriers (AGENTS.md: queue plans never run in parallel slots).

## Done - 2026-12-17

Turned into ds-01-spec-audit.md ... ds-21-audit-articles-talk-park-compass.md, queued in
that order. WHAT and WHY: new `.specify/guidance.md` (communication help, articles,
question game); `home-and-records.md` (home body entry, faster fear, inherited family
animations, footer band and column alignment, `#/new`, record type `people` with groups,
Body page; the outdated first `partner` row of the table removed); `liquid-interaction.md`
(no tap-on-empty splash, soap-bubble hover); `design-rules.md` (Components, Design
artifact). Where each sentence of the request landed:
- spec drift check -> ds-01; communication advice -> ds-13; question game -> ds-14;
  articles, codes, links, per-language files, Misty's offer -> ds-12 (+ ds-13 articles)
- family + surroundings unified with groups and hierarchy -> ds-11
- choice panels (search, preferred, alphabetical, confirm ring, keyboard) -> ds-06
- background-tap drop and journal draggable drops -> ds-02; settings footer -> ds-03;
  fear faster -> ds-03; home "Iný pocit" -> "Telesné prejavy" -> ds-03 (+ ds-10)
- broken filter -> ds-02; filter groups, hint, general bottom, inherited animations -> ds-09
- soap-bubble hover -> ds-08; body page -> ds-10; manual with slider, combobox, range
  selector, "Teplo", the "x" shift, day rating -> ds-05 + ds-07
- small design defects (journal tabs underline, widths) -> ds-03 + audits ds-16..ds-21
- the design plan chain with fix plans and artifacts -> ds-05, ds-10, ds-16..ds-21
  (design-fix-1..6 written by the audits); README with scenarios and articles -> ds-15;
  Misty tap -> `/new` with the page header -> ds-04
- Nothing dropped. The `design` skill is user-only (`disable-model-invocation`); tested
  2026-12-17: an interactive session whose first message is `/design ...` loads it as if typed (`-p` does not), so design steps carry `[design]` and the runner starts them so;
  `/design` always makes a NEW artifact, so each design plan has its own.
