# Improve round 4 - kids, profiles and first run

Focus: kid mode, child profiles and "log for a child", guest mode, PIN, onboarding (first
run), help center, Slovak texts. Audit 2026-12-16 with the Playwright MCP on the dev server,
fresh isolated browser, Slovak UI, 390x844, then 1440x900. Rounds 1-3 (`improve-1.md` logging,
`improve-2.md` partner, `improve-3.md` insight) are read; nothing below undoes them.
`BACKLOG.md` holds no entry in this focus.

## Audit

| Requirement | Rating | Reason |
|---|---|---|
| First run: hand, mode, tap the drop; skippable, shown again from settings | met | three cards, back and skip, the drop pulses; "Ukázať úvod znova" in settings |
| First run explains the city metaphor once (brief: 3-step intro "you are a city") | **missing** | the intro never mentions the city; the metaphor lives only in help and on the city screen |
| First run "Pre dieťa" | met poorly | it turns the owner's own profile into kid mode; a parent setting up for a child gets no child profile, and the parent's journal is then the child's |
| Kid mode naming | met poorly | first run says "Pre dieťa", settings "Jednoduchý režim", hints "kvapka s tvárou" vs "s tváričkou"; adult hint "Všetky pocity, jednoduché slová" says simple words for adults too |
| Kids: 6-8 core feelings, faces | met | kid log and quick log show 8 face drops, one tap logs |
| Kids: friendly drop asks simple picture questions | met | "slniečko alebo dažďový mrak", "búrka alebo hmla", at most 3 questions |
| Kids: Tune pools readable by a child | met poorly | in kid mode the pools carry adult family names ("Ohrozenie a únik", "Prekážka a stret", "Na pomedzí"); a child cannot read them |
| Kids: either/or question answers | met poorly | "Búrka / Hmla / Možno / Neviem": "Možno" does not answer "storm or fog?"; "a bit of both" is meant |
| Kids: anchor the body signal and need first (brief) | met poorly | tired / hungry / unwell chips exist, but adult-worded ("Hrá v tom úlohu telo alebo nejaká potreba? (nepovinné)") and below the save button; nothing about play that went wrong or fear of failing |
| Parent logs a child's feeling quickly in the child's profile | met poorly | menu, Nastavenia, open "Profily a hostia", "Zapísať za Ema": 4 taps and a scroll before the faces; the faces sheet itself is good (1 tap, body and area optional) |
| Which profile is in use | met poorly | home shows no name; on a shared phone a parent can log into the child's journal unknowingly; the switch is a hidden long press |
| Child cannot reach the parent's journal | met poorly | holds only with an owner PIN; adding a child with no owner PIN gives no hint to set one |
| Child profile: mode forced, no people management | met | settings hide the mode switch and profile actions in a child session |
| Rewards for a child | met | a kid log shows "Máš novú nálepku na dnes" from the child's own entries |
| Help center: kids and parents | met | "Pre deti a rodičov" with weather metaphor and parent tips |
| Help center: profiles, PIN, guest | **missing** | no topic says what a PIN protects, that a forgotten PIN cannot be recovered, or how guest mode works |
| Slovak written natively | met poorly | "Zapísať za Ema", "Zapísané pre Ema" (no declension of a name: needs a form without the name in a case), tagline "Naladi sa" (neither "Nalaď" nor "Naladí"), "appke"/"appku" slang beside "aplikácia", "Klepni" and "Ťukni" mixed, PIN error "Tento nie." |
| Guest mode: start needs the owner PIN, demo data, owner data locked | met | button disabled until a PIN exists with the reason shown; home shows the banner and demo feelings; survives a reload |
| Guest mode: hand the phone over and take it back | met poorly | the guest starts on the settings screen (the owner must go home first); leaving needs the PIN (works); no line says the guest's taps are wiped |
| PIN: set, confirm, change | met poorly | set and change work (current, new, again), but no warning that a forgotten PIN cannot be recovered and no confirmation once it is set |
| PIN: wrong PIN and lockout | met poorly | 5 tries, then 30 s wait with a countdown (met); the count has no plural forms: "1 pokusov", "4 pokusov", EN "1 tries" |
| Desktop 1440x900: first run | met poorly | card centered, drops in the far corners 1300 px apart; the question "V ktorej ruke držíš telefón?" makes no sense at a desk |
| Desktop 1440x900: profiles and kid log | met | the people list and actions wrap well; the faces sheet opens centered, 4 by 2 |

## User voices (accessed 2026-12-16 unless dated)

Child-facing design
- Too game-like and stimulating, "made tantrums worse"; games "high sensory, violent" - Mightier, [Trustpilot, 2024-04-22 and 2026-12-01](https://www.trustpilot.com/review/mightier.com), [parent app reviews](https://justuseapp.com/en/app/1536605733/mightier-parent-app/reviews)
- Wants audio for kids who cannot read yet; more faces and emotions; content "so short he was left wanting more" - Zones of Regulation, [complaintsboard, 2023-10-31 to 2023-11-05](https://www.complaintsboard.com/the-zones-of-regulation-b181078)
- Feelings hard for a child to understand - Feely, [App Store](https://apps.apple.com/us/app/feely-emotion-tracker-for-kids/id6478607762)
- Meditation "too much talking" for a 4-year-old - Moshi Kids, [Trustpilot, 2022-12-06](https://www.trustpilot.com/review/moshikids.com)
- Feeling images could have audio; parents new to it need a mini tutorial - Emotionary, [Common Sense Media](https://www.commonsensemedia.org/app-reviews/emotionary-by-memu)
- A 12-year-old: "not really" made for my age - Smiling Mind, [reviews, 2026-11-19](https://justuseapp.com/en/app/560442518/smiling-mind)

Parent logging and child profiles
- A child's play does not show in the parent app - Mightier, parent app reviews above
- Used with several children; access to all but one child lost unless upgraded - Mightier Trustpilot 2026-02-01; ParentEase App Store (search summary only)
- A second parent cannot share it - Piku Calm Kids, [App Store, 2021-01-08](https://apps.apple.com/us/app/piku-calm-kids/id1515706450)
- Mixed feelings in one entry; the "reason" step optional; fix an entry's time later - How We Feel, [reviews, 2026-09-16](https://justuseapp.com/en/app/1562706384/how-we-feel/reviews)
- Wants to see the child's answers and chosen tools - Zones of Regulation, complaintsboard above

Privacy, PIN, accounts
- An app lock so "someone using my phone" cannot read it - How We Feel, page above
- Child accounts demand a real name, birthdate and photo with no anonymous option - [unstar.app, 2026-04-16](https://unstar.app/de/blog/kids-parenting-app-reviews-what-parents-complain-about-2026)
- Kids can share 48 hours of mood history with friends; privacy settings need checking - Mood Meter, [Common Sense Media](https://www.commonsensemedia.org/app-reviews/the-mood-meter)
- Account required; sign-in failures, blank screen after login - Smiling Mind, page above
- Three years of data lost by the service - Finch, [Trustpilot, 2026-03-27](https://www.trustpilot.com/review/finchcare.com)

Onboarding and help
- Setup "took a bit"; an assessment freezes with no way back - Mightier Trustpilot 2026-09-02; HeyKiddo, [App Store, 2024-09-30](https://apps.apple.com/us/app/heykiddo/id1597150543)
- Questions not answered before buying ("subscribe first") - Moshi Kids, Trustpilot 2025-12-20

Money and nagging
- Trials that turn into large charges, no reminder before renewal - Mightier, Moshi Kids, Finch, Trustpilot pages above (2023 to 2026)
- Locked content shows "ask your parents" about 50 times a day - unstar.app above

Language
- No kids emotion app checked offers Slovak or Czech; Piku and HeyKiddo are English only; Spanish is praised as a plus - Daniel Tiger for Parents, [reviews, 2026-07-09](https://justuseapp.com/en/app/1185651115/daniel-tiger-for-parents/reviews); App Store pages above

Not found: Reddit threads (search returned none), a complaint about a child reaching a
parent's area in a feelings app, a complaint about guest or try-first modes.

## Decision list

Ranked; each keeps local first, no guilt mechanics, no therapy claims, liquid as the
interface, EN and SK written natively.

1. [x] **Children on home.** WHAT: when child profiles exist and an adult uses the app,
   home shows a small row "Za deti" / "For the kids" with each child's drop and name; a
   tap opens that child's faces sheet (`KidLog`). WHY: parent logging met poorly (4 taps
   and a scroll); voices "a child's play does not show in the parent app", "several
   children". Keeps: the entry goes to the child's own profile on this device; hidden in
   a child or guest session. Files: `Home.svelte`, `KidLog.svelte`, locales. Check: e2e
   adds a child, logs from home in 2 taps, the child's journal holds it.
2. [x] **Who is here.** WHAT: with more than one profile, home shows the active profile
   (drop and name, "Ja" for the owner) as a button that opens the profile switcher.
   WHY: "which profile is in use" met poorly, the switch is a hidden long press. Keeps:
   switching still asks the target's PIN. Files: `Home.svelte`, locales. Check: MCP at
   390x844, the name shows and the switcher opens.
3. [x] **First run for a child.** WHAT: the "for a child" choice asks for the child's
   name; finishing creates a child profile, keeps the owner adult and switches to the
   child; the card says the parent's own journal is locked with a PIN in settings.
   Without a name it falls back to kid mode on the owner (today's behavior). WHY: first
   run "Pre dieťa" met poorly (the parent's journal became the child's). Keeps: no real
   name required (any nickname), nothing leaves the device. Files: `FirstRun.svelte`,
   `profile-state.svelte.ts`, locales. Check: MCP drive at 390x844.
4. [x] **Words a child reads.** WHAT: in kid Tune the pools carry kid family names
   (`family.<id>.kid`, e.g. "Strach", "Hnev", "Smútok", "Radosť"); the either/or kid
   question offers "Trochu oboje" / "A bit of both" in place of "Možno"; the body and
   need line is worded for a child ("Si unavený, hladný alebo ti niečo nevyšlo?").
   WHY: kid pools, either/or and body anchor met poorly; voice "feelings hard for a child
   to understand". Keeps: same answers in the engine (both = maybe). Files: `Tune.svelte`,
   locales. Check: MCP kid Tune at 390x844.
5. [x] **PIN and guest, said plainly.** WHAT: a help topic "Profily, PIN a hosť" /
   "Profiles, PIN and guest" (what a PIN protects, that a forgotten PIN cannot be
   recovered, how guest mode starts and ends, that guest taps are wiped); the new-PIN pad
   shows "Zapamätaj si ho, obnoviť sa nedá"; a toast once a PIN is set; adding a child
   while the owner has no PIN shows a line to set one; guest mode starts on home. WHY:
   help topic missing, PIN and guest handover met poorly; voice "an app lock so someone
   using my phone cannot read it". Files: `Help.svelte` topics, `PinPad.svelte`,
   `Profiles.svelte`, locales. Check: MCP drive, help link opens the topic.
6. [x] **Slovak and plurals.** WHAT: tries left with plural forms (`Intl.PluralRules`,
   EN and SK); "Tento nie." becomes "Nesedí."; tagline "Nalaď sa na to, ako sa cítiš.";
   name forms without a case ("Ema: zapísať pocit", "Zapísané: Ema"); "appka" becomes
   "aplikácia"; one verb "ťukni"; one name "Detský režim" with one hint, adult hint
   "Všetky pocity aj jemné odtiene". WHY: Slovak met poorly, PIN plural. Files: locales,
   `PinPad.svelte`, pure plural helper in `i18n.svelte.ts`. Check: unit test for the
   plural helper; grep for "appk", "Klepni", "Naladi".
7. [x] **First run tells the city, and fits a desk.** WHAT: the last card adds one line
   "Z tvojich zápisov vyrastie mesto, mapa toho, kde citovo žiješ."; on a wide screen
   (fine pointer) the hand card asks "Na ktorej strane chceš kvapku?". WHY: city metaphor
   missing in the first run (brief), desktop first run met poorly. Files: `FirstRun.svelte`,
   locales. Check: MCP at 390x844 and 1440x900.

Rejected
- Spoken feeling names for children who cannot read: Slovak voices are missing on many
  devices, so the SK interface would be weaker than EN; faces and colors carry it now.
- Levels, streaks or more rewards for children: voices say game mechanics overstimulate
  ("made tantrums worse"); the daily sticker stays the only reward.
- Child accounts with birthdate or photo: voices object; a nickname is enough.
- A parent reading a child's entries on another device: needs the relay or pairing per
  child, a sharing topic for round 5, not kid mode.
- A PIN recovery path: there is no account or server to recover through; saying so
  plainly (decision 5) is the honest answer.
