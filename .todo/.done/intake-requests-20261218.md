# Intake - frame, settings, profiles, records, finder, body, encryption (owner, 2026-12-18)

Not a plan and not queued: the ledger of the owner's request. Every sentence is one ID
below, every ID belongs to exactly one plan `rq-*.md`. Each plan's `## Done` names its IDs
as done or left out (with the reason). `rq-14-audit.md` checks every ID against the
running app, ticks it here and moves this file to `.todo/.done/`.
Server items of the same request live in the server repository, not here.

## The owner's request (verbatim, Slovak; client part)

Teraz UI: https://feeltuner.com/ - otvorenie menu nemá peknú animáciu, nechaj to otvoriť ako
"rozliatie". V nastaveniach https://feeltuner.com/#/settings je animácia "pruženia" tlačidla a
comboboxu - teda komponentov, príliš extrémna, mala by byť len jemná (nemá presahovať okraj
miesta kde patrí). Pri tmavej téme je hlavička príliš tmavá, má byť viac ako footer - teda
skoro ako pozadie, alebo ešte lepšie, hlavičku aj footer daj rovnakou farbou, jemne svetlejšou
ako pozadie pri danom mieste (dneska je viac svetlejšie ako by som chcel), a jemne tmavšou
farbou pri tmavej téme (dneska je príliš tmavá podľa mňa, najmä hore). Múdre návrhy priamo v
zariadení - nie je to na celú šírku, neviem prečo, fixni to. Premenuj "len v dňoch bez kvapky"
-> "len v dňoch bez záznamu". "Príde, keď je FeelTuner otvorený na pozadí; nainštalovaná
aplikácia ju môže dostať aj zatvorená, ak to prehliadač dovolí." "Notifikácia príde približne v
nastavenom čase, ak to dovoľuje prehliadač alebo systém zariadenia kde je táto aplikácia
nainštalovaná." Pri zapnutí je "Čas" oddelený čiarou - nemal by byť. Tiež tam daj vysvetlenie
ako "Približný čas notifikácie". Tlačidlo menu sa postaví hore vpravo - nebude v dolnom riadku,
ale na tom riadku kde je logo/back a názov .. logo a back bude vždy vľavo a menu tlačidlo vždy
vpravo, ak je šírka príliš široká tak na okrajoch strednej časti vhodnej šírky, ak je úzke, tak
názov na dva riadky vhodne zalomený a jemne menší. Animácie pohybu emócií majú byť v náhodných
časoch (momentálne sú akoby v slotoch a polovica sa animuje v jednom čase a druhá polovica v
druhom, vyzerá to veľmi neprirodzene). Spôsob pridania emócie bude len kliknutie na už vybranú -
alternatíva - kliknutie na Mistyho a malé plus nech je zrušená. ZOZADU a SPREDU musí byť priamo
nad hlavami postáv. V strede medzi postavami asi na úrovni kolien bude tlačidlo (+) ktoré zapne
režim označovania viacerých vecí do jedného celku, po kliku na prvú vec sa zmení na (<check>) a
po potvrdení sa objaví klasický panel na hodnotenie pocitu. Slider pre silu pocitu bude mať
nadpis a stavy teda: "Sila pocitu · Stredne · 3/5" pričom sila pocitu je zvýranené a daný
stupeň a hodnota je zoslabené. Všade kde je slider a má to číselné hodnotenie bude uvedená sila
rovnakým spôsobom ako pri tomto paneli, teda Nadpis bodka slovo bodka a stupeň zlomkom, čiže
napr. aj na Kvalita spánku a podobne. Zmeniť profil bude ako tlačidlo v menu so šípkami vľavo
vpravo (alebo nájdi vhodnejšie) hneď vľavo vedľa X. Môj režim (či som dospelák alebo dieťa) sa
nesmie zmeniť zmenou v profiloch. Spustiť režim hosťa má pri kliku vysvetliť že tento režim je
vhodný len keď ostatné profily sú zamknuté, ináč sa hosť dostane aj do mojich denníkov a hneď
ponúkne pridať pin do môjho profilu v ktorom som teraz prihlásený. Ak je profilov viac a žiaden
nemá pin tak vysvetlí že viacero profilov nie je zamknutých ale aj po upozornení aj po ponuke na
pridanie pinu umožní zapnúť režim hosťa (ten sa ukončí normálnym prepnutím profilu). Pridať
človeka - nemá naskočiť hneď jeho profil ale má sa zobraziť pridávanie ako pri novej inštalácii
- teda výber či ide o dospelého alebo dieťa a zadanie jeho mena, potom sa objaví jeho plocha. O
mne a Upraviť profil zlúč na Môj profil. Neviem čo je "používa sa" v riadku s menom - nemení sa
to a je to zbytočné, potrebujem tam len check tlačidlo ako pri pridávaní prvého nového účtu pri
mene a bude to možné len ak už neexistuje profil s takým menom. Celá tá sekcia Môj profil musí
byť redizajnovaná. Výber guličky s farbou bude ako zmiešavač farby - otvorí sa panel so stredom
s "vodovou" guličkou, a okolo neho základné farby.. klikom na danú farbu dúhy (plus čierna na
stmavenie a biela na zosvetlenie) sa pridá daná farba a zmieša sa.. čiže môže kliknúť na žltú,
potom žltú, potom červenú a potom bielu a vznikne približne taká #EB7A29 v strede a keď klikne
na tú v strede tak sa potvrdí, keď klikne mimo tak sa zruší. Tlačidlo Zmeniť profil nemá čo
robiť v Môj profil. V menu aj kliknutie na farebnú guličku otvorí profil (nie len klik na text)
a klávesové skratky ako "M" a "N" z menu zruš (v aplikácii môžu zostať). Tlačidlo Otvoriť súbor
tu: https://feeltuner.com/#/people je nejaké zvláštne, na hornej polovici je iný kurzor ako
dole. "Bez PIN-u na profile sú záznamy o partnerovi a intímne záznamy v zariadení uložené
nešifrované." - toto netreba. A ak je to možné chcem aby záznamy boli uložené nečitateľne aj bez
pinu a aplikácia ich pri otvorení dešifrovala - ak by to nebol performance problém. Otázky na
rozhovor nebudú v Doladenie ale v samostatnom bloku Otázky na rozhovor. Ľudia a skupiny treba
redizajnovať - má tam byť systém pridávania / odoberania skupín a ľudí do skupín - ale neviem ako
to vylepšiť, možno len zobrazovať chipy skupín a potom chipy ľudí v skupinách ktoré majú ľudí a
x ich vyradzovať a chip + ich pridávať. Sekcia Čo potrebujem od svojich ľudí by asi mala
zobraziť aj moje nastavenie vzťahových potrieb (to sa tak rýchlo nemení) okrem tých textov čo
tam sú. Do intímneho denníka má byť možnosť zapísať aj textovú poznámku - tak ako do každého
ďalšieho záznamu - všetky tieto záznamy majú skončiť v jednom denníku, len sú to zápisy rôznych
typov. Zápis Denník je zasa len text. Tieto zápisy tu https://feeltuner.com/#/new/people...
ľudia partner intímne a podobne - nie sú dizajnovo správne, preblikáva mi tam posuvník raz
horizontálny, raz vertikálny, nemajú možnosť pridať poznámku k zápisu, .. všetko to má byť
konštantnej šírky (ako https://feeltuner.com/#/body) a rovnakého dizajnu (pozor, nepokaz mi
dizajn kde je to už dobré). Vyhľadávač pocitov by mal fungovať spolu s filtrom rovnako: čiže na
jednej obrazovke môžem písať a nad tým mám nejaké tlačidlá ako "Príjemné  Namiesto tlačidla
menu vo footri tam budú hry. Ak mám strach o iných? - nemal by strach byť súčasť filtra
kategórie "S inými"? Filter sprav tak, že je tam to vstupné políčko na text, a potom emotikony
- príjemné nepríjemné ako tváričky (nejednoznačné sa prikláňajú na obe strany), bodka, pokojné
(asi hlavná cesta alebo list stromu) a napäté (možno križovatka? alebo siréna polície), bodka, o
mne (špirála dnu) o niekom (volanie / kričanie do diaľky) o situácii (auto/radar/kompas/stopy?),
bodka, minulosť (šípka späť) súčasnosť (centrálny bod) budúcnosť (šípka vpred), bodka, sám
(bodka) s niekým (niečo ako sieť mesh - 5 ramenná s bodkou vnútri) a podobne... po kliku na
niečo sa zobrazí pod vstupom text Filter: pokojné <bodka> o mne <bodka> sám... a podobne podľa
zvolenej kombinácie. | Okrem toho že animácie emócií majú začínať v rôznych časoch aby boli viac
náhodné, mohli by byť aj rôznych dĺžok (+/- 30 % napr.) | Misty ani dolný riadok nebude pri
otvorenom menu. | Keď kliknem na Misty nechcem to divné menu čo vidím teraz ktoré sa zobrazuje
aj s horiznontálnymi a vertikál posuvníkmi sem tam.. chcem aby všetko fungovalo na "guličkových
ponukách" teda guličky s pocitmi sa odsunú hore (ak je dosť miesta) alebo úplne zmiznú a
vysunú sa nové guličky s ponukou Pocity, Telesný prejav, Ľudia, Môj deň, Zápis do denníka,
Partner, Intívne a podobne... podľa toho čo je povolené. Telesné prejavy z hlavného menu preč.

## Ledger

- [x] C01 Menu drawer opens with a "pour" (rozliatie) animation - rq-01
- [x] C02 Settings: springy button/select motion subtle, never past its slot - rq-02
- [x] C03 Header and footer one shared colour: light = slightly lighter than the page (less than today), dark = slightly darker (less dark than today, mainly the header) - rq-01
- [x] C04 "Múdre návrhy priamo v zariadení" card full width - rq-02
- [x] C05 "len v dňoch bez kvapky" -> "len v dňoch bez záznamu" - rq-02
- [x] C06 Reminder hint text replaced by the owner's sentence - rq-02
- [x] C07 Reminder on: no divider above "Čas"; hint "Približný čas notifikácie" - rq-02
- [x] C08 Menu button in the header row right, back/logo left; wide: edges of the centre column; narrow: title on two lines, slightly smaller - rq-01
- [x] C09 Footer: Games where the menu button was; it opens a bead menu, first (only) bead Komunikačné karty - rq-05
- [x] C10 Emotion idle motion: random start per drop, duration +/-30 % - rq-04
- [x] C11 A feeling is added only by tapping an already marked one; Misty tap + small plus removed - rq-04
- [x] C12 ZOZADU / SPREDU right above the figures' heads - rq-06
- [x] C13 Body: (+) between the figures at knee height = multi-mark mode, becomes (check) after the first mark, confirm opens the feeling panel - rq-06
- [x] C14 Strength slider header "Sila pocitu · Stredne · 3/5" (title strong, rest dimmed) - rq-03
- [x] C15 Every numeric slider uses the same header (e.g. Kvalita spánku) - rq-03
- [x] C16 Menu: change-profile button (arrows or better) right left of X - rq-01
- [x] C17 My adult/child mode never changes through an edit of other profiles - rq-07
- [x] C18 Guest mode: explain on tap, offer a PIN for the current profile; several unlocked profiles: warn, offer PIN, still allow; guest ends by a normal profile switch - rq-07
- [x] C19 Add a person: onboarding-like flow (adult/child, name), then their home - rq-07
- [x] C20 "O mne" + "Upraviť profil" merged into "Môj profil" - rq-08
- [x] C21 Name row: no "používa sa"; a check button like first run, enabled only for a unique name - rq-08
- [x] C22 Môj profil redesigned as a whole - rq-08
- [x] C23 Colour as a paint mixer (watery centre, rainbow + black + white around; centre confirms, outside cancels) - rq-09
- [x] C24 No "Zmeniť profil" button in Môj profil - rq-08
- [x] C25 Menu: the colour bead opens the profile too; no M/N shortcut hints in the menu (keys stay in the app) - rq-01
- [x] C26 #/people "Otvoriť súbor": one cursor over the whole button - rq-02
- [x] C27 Hint "Bez PIN-u na profile sú záznamy..." removed - rq-13
- [x] C28 Records stored unreadable without a PIN too, decrypted on open, if fast enough - rq-13
- [x] C29 Conversation questions in their own settings block "Otázky na rozhovor", not in Doladenie - rq-02
- [x] C30 People and groups redesigned: group chips, people chips per group, x removes, + adds - rq-11
- [x] C31 "Čo potrebujem od svojich ľudí" also shows my relationship-needs setting - rq-11
- [x] C32 Intimate record takes a text note like every record; all kinds land in the one journal - rq-10
- [x] C33 The diary record is text only - rq-10
- [x] C34 #/new/<kind> records: no flickering scrollbars, a note on each, constant width like #/body, one design (keep what is already good) - rq-10
- [x] C35 Finder search and filter on one screen: input with the filter toggles above - rq-12
- [x] C36 "Ak mám strach o iných?" folded into the filter's "S inými" category - rq-12
- [x] C37 Filter as icon toggles in dot-separated groups + "Filter: pokojné · o mne · sám" under the input - rq-12
- [x] C38 Open menu hides Misty and the bottom row - rq-01
- [x] C39 Misty tap: bead menu (feeling beads move up or away, new beads slide out per allowed kinds); no scrolling pill column - rq-05
- [x] C40 Body expressions out of the main menu - rq-01

## Done - 2026-12-18
Audit (rq-14): all C01-C40 ticked. Each rq plan Done holds the evidence; re-checked in the running app (sk, 390x844, dark for theme): reminder and AI texts and widths (C04-C07), file button cursor (C26), open menu without Misty and bottom row, change-profile arrows (C16 C38 C40), Misty bead menu (C39), body labels and (+) bead (C12 C13), Moj profil content (C20 C22 C24 C29 C31).
Not re-driven by hand (covered by the plans e2e): colour mixer cancel, guest flows, dark/high-contrast pixel look of the bar (chosen by eye in rq-01). Nothing fixed, nothing moved to new plans.
