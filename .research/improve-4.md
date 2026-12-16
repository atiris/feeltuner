# Improve round 4 - kids, profiles and first run

Focus: kid mode, child profiles and "log for a child", guest mode, PIN, onboarding (first
run), help center, Slovak texts. Audit 2026-12-16 with the Playwright MCP on the dev server,
fresh isolated browser, Slovak UI, 390x844. Rounds 1-3 (`improve-1.md` logging,
`improve-2.md` partner, `improve-3.md` insight) are read; nothing below undoes them.
`BACKLOG.md` holds no entry in this focus.

## Audit (390x844 done; guest, PIN pad and 1440x900 still to drive)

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

(pending; draft candidates from the audit so far, to be weighed and ranked:
children's faces on home or in quick log for a one-tap "log for Ema"; the active
profile's name visible on home when more than one profile exists; first run "for a
child" creates a child profile beside the owner and asks for the owner PIN; kid family
names on Tune pools and "a bit of both" for either/or kid questions; kid-worded body and
need anchors ("tired, hungry, something did not work") before the save; a help topic on
profiles, PIN and guest including "a forgotten PIN cannot be recovered"; one sentence
of the city metaphor in the first run; Slovak fixes: name forms without case endings,
tagline, "aplikácia" instead of "appka", one verb "ťukni", PIN error text.)
