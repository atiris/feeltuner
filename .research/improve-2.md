# Improve round 2 - partner, family and intimacy

Focus: share levels, "what helps me now" (needs), talk requests, help calls, pairing,
relay notifications, intimate diary. Audit 2026-12-16 with the Playwright MCP: two fresh
Slovak browser contexts at 390x844 paired through files, both on a local relay
(`../feeltuner-server`), then the diary at 390x844 and 1440x900. Round 1
(`improve-1.md`) touched none of these screens; nothing here undoes it.

## Audit

| Requirement | Rating | Reason |
|---|---|---|
| Share levels per entry and a profile default | met | four chips with a one-line hint in Tune, the edit sheet and settings; snapshot obeys them (unit tests) |
| Check-in stays 2-3 taps "+ optional share switch" (brief) | met poorly | quick log has no share choice at all; a person must open the journal and edit the entry to share or flag "let's talk" |
| Partner circle is modular: who does not pair sees nothing extra | met | people, needs and diary live in one settings fold |
| Reaching my people | met poorly | "Moji blízki" is only a link inside Settings > "Zdieľanie a server"; nothing on home or in the menu, 4 taps |
| "What helps me now" (love languages and alternatives) | met poorly | seven chips exist, but only in settings and the save sheet; the status never ages, so a need from last week still reads as "now" to the partner; no "reassurance" need although space is often read as rejection |
| Partner sees state and "what can we do from our position" | met poorly | shown on the people page only; 37 of 61 Slovak `for_close` texts assume a man ("vypočuj ho", "Ostaň pokojný") |
| Talk request with topic, answer now / later / not now | met | works through the relay; answers show on both sides |
| Help call | met poorly | arrives silently unless a push is granted: the receiver's home shows nothing, the relay is pulled only while the people page is open; on that page it is a small salmon line between other text; the receiver cannot answer it ("I'm coming") |
| Relay: a partner learns of a talk topic without scanning (product principle) | **missing** | with the relay on nothing goes out by itself: every state needs "Poslať môj stav" per person; an entry flagged "let's talk" never reaches the partner until that tap |
| Pairing by QR or file, safety code | met | both sides show the same 6-digit code; 2 codes to scan, status says what to do next |
| Privacy wording | met poorly | people intro says "nikdy cez server" also when the relay is on; diary says "ani v exportoch" while the backup offers it after a separate confirmation |
| Intimate diary: PIN locked, encrypted, kept out of stats/city/journal | met | e2e `intimate.spec.ts`; ciphertext at rest |
| Diary content: mood and energy before/after, closeness, desire/refusal, tiredness, stress, note | met poorly | eight native browser sliders in one column, all preset to 3, no before/after grouping; list shows only closeness and desire as text; delete has no confirmation; entries cannot be edited |
| Diary note shared explicitly to one partner | **missing** | spec allows it, never built (backlog P3) |
| Desktop 1440x900 | met poorly | people page fine in one column; diary sliders stretch to 800 px and the save button falls below the fold |

Ease of use, readability, visual quality, urge to play (per screen, 1-5):
people (sender) 3/3/2/2, people (receiver with a help call) 2/2/2/1, share settings 3/3/3/2,
diary form 3/3/1/1, diary list 3/3/2/1, diary desktop 3/3/1/1. The people page is a wall of
equal pills; "Potrebujem ťa hneď" and "Odobrať" look like the harmless buttons next to them.
(The flat band below the fold in full-page screenshots is the fixed canvas, not a bug.)

## User voices (accessed 2026-12-16 unless dated)

Privacy and what the partner sees
- Per-item visibility (everything / summary / hidden) is the valued part - Honeydue, [Experian](https://www.experian.com/blogs/ask-experian/honeydue-app-review/)
- Private notes next to shared data, and share one note with the partner - Love Nudge, [reviews](https://justuseapp.com/en/app/495326842/love-nudge/reviews)
- A reveal bug showed the partner's answer too early; trust breaks at once - Lasting, [ChoosingTherapy, 2026-07-29](https://www.choosingtherapy.com/lasting-app-review/)
- Never use app answers as evidence in an argument - [Digital Trends](https://www.digitaltrends.com/mobile/best-apps-for-couples/)

One partner less engaged, and finding what arrived
- Answers locked until the partner answers; the app stalls - Paired, [reviews](https://justuseapp.com/en/app/1469609343/paired-relationship-couples/reviews)
- The partner could not find answers unless they tapped the notification at once - Paired, [HuffPost UK, 2020-11-27](https://huffingtonpost.co.uk/entry/paired-app-review-relationships-advice_uk_5fbd3010c5b68ca87f7f0f54)
- "Let me see my partner's answers without going through all questions" - Lasting, [reviews](https://justuseapp.com/en/app/1225049619/lasting-marriage-couples/reviews)

Notifications and guilt
- Reminders keep coming after the thing is done; remind only when unanswered - Paired, reviews above
- Notifications do not fire, so both forget - Paired / Cupla, [Unstar, 2026-06-27](https://unstar.app/blog/paired-lasting-love-nudge-evergreen-cupla-couples-apps-ranked-2026)
- Streaks make a meaningful thing a chore; "homework" feel - Together, [Product Hunt](https://www.producthunt.com/p/together-6/together-9); Lasting, Unstar above
- Prompts repeat after a month - Evergreen, Unstar above

Paywalls
- Everything but one daily question locked; both partners pushed to pay - Paired, reviews and Unstar above
- Locked dares, wish for a one-time purchase; bought content removed by an update - Desire, [reviews](https://justuseapp.com/en/app/923073855/desire-couples-game/reviews)

Talk and repair
- Reply under each answer instead of a general chat - Paired, reviews above
- Cookie-cutter advice not tied to the couple's actual state - Paired, HuffPost UK above
- A "completed" tap gave no confirmation - Desire, reviews above

Love languages and needs
- No evidence for one primary language; needs shift with the situation (touch under stress) - Impett et al., [U of T News, 2024-01-04](https://www.utoronto.ca/news/little-evidence-linking-five-love-languages-healthy-relationships-researchers-say); [APS Observer, 2024-02-15](https://www.psychologicalscience.org/publications/observer/teaching-current-directions-love-languages.html)
- A "love tank" number cannot say which need matters now - Love Nudge, reviews above
- Wanted beyond couples: a family version - Love Nudge, reviews above
- Asking for space works when framed "about me, not us" with a time to reconnect - [Talkspace](https://www.talkspace.com/blog/need-space-from-partner/)

Intimacy
- Desire mismatch handled by a both-must-tap reveal - Couplewink, [App Store](https://apps.apple.com/app/id6762482568)
- Lock, entries stay on the device - Intima Tracker, [App Store](https://apps.apple.com/us/app/intima-tracker/id6772468019)

Pairing and connection
- Partner profile vanished, re-pair needed; online-only apps misbehave offline - Paired / Love Nudge, Unstar and reviews above
- Long distance: a small shared touch signal is missed since Couple shut down - r/LongDistance (2024-12-17, via search summary)

## Decision list

1. [x] **Help and talk reach you anywhere** - WHAT: the app pulls the relay on start,
   when it becomes visible and every minute while open, not only on the people page;
   an unanswered help call or talk request shows on home as a liquid card with its
   answers in place; home shows a "Moji blízki" link once someone is paired; on the
   people page incoming help sits on top in the threat hue, and the call button is set
   apart from the harmless ones. WHY: help call requirement; voices "could not find it
   unless they tapped the notification", "notifications do not fire". Keeps: nothing
   for people who never paired; no push added, no badge counts. Files: `Home.svelte`,
   new `PeopleNews.svelte`, `relay-state.svelte.ts`, `People.svelte`, locales. Check:
   e2e help call answered from home.
2. [x] **Answer a help call** - WHAT: "Idem" / "Zavolám ti" / "Teraz nemôžem, ozvem sa"
   (on my way / I'll call / can't now) as sealed answers; the caller sees the answer.
   WHY: help call loop; voice "a tap gave no confirmation". Keeps: server unchanged
   (sealed talk blobs). Files: `data/talks.ts` (+test), `People.svelte`,
   `PeopleNews.svelte`, locales. Check: unit test of the answer sets; part of e2e 1.
3. [x] **With the relay on, sharing goes out by itself** - WHAT: after an entry is
   saved or edited with a shared level, or the needs status changes, a sealed snapshot
   goes silently to every person reachable through the relay; an entry flagged
   "let's talk" also wakes the partner with the talk notification. Plain state never
   pushes a notification. WHY: product principle "a partner learns of a talk topic
   without scanning"; voice "notifications do not fire, both forget". Keeps: local QR/
   file unchanged, no nagging, nothing when nobody is paired. Files: new
   `app/share-out.ts`, save paths (`QuickLog`, `Tune`, `EntrySheet`, `ShareSettings`).
   Check: e2e relay spec: a flagged entry appears on the partner's side without "send".
4. [x] **Share in the check-in** - WHAT: once someone is paired, the quick log's last
   step shows who sees the entry (the share chips with the default chosen) and the
   "let's talk" flag at full. WHY: brief "check-in 2-3 taps + optional share switch".
   Keeps: one optional tap, hidden for people who never paired. Files: `AreaAfter.svelte`
   (or the step that ends the quick log), `QuickLog.svelte`, `KidLog` untouched (kids
   never share). Check: audit row.
5. [x] **Needs are about now** - WHAT: the needs status is set on the people page too
   (my own card on top); it carries its time, the partner reads "od 14:20", and a
   status older than 24 h is not sent; a new need "Uistenie, že sme v poriadku"
   (reassurance); the partner's view of "space" says it is not about them. WHY:
   research "needs shift with the situation", voices on space and reassurance. Keeps:
   ids language neutral, old statuses read fine. Files: `domain/share.ts`,
   `domain/snapshot.ts` (+tests), `People.svelte`, locales.
6. [x] **Neutral, honest Slovak** - WHAT: all `for_close` texts gender neutral; people
   intro tells the truth with the relay on; diary privacy says exports need a separate
   yes. WHY: Slovak written natively for any reader and partner; privacy wording.
   Files: `sk.json`, `en.json`. Check: grep for "ho |mu |pokojný" in `for_close`.
7. [x] **A liquid, editable intimate diary, one note to one partner** - WHAT: five-drop
   scales (tap a drop, size is the value) grouped as before/after pairs; edit an entry,
   delete with confirm; the list shows each entry as a small closeness/desire drop;
   on desktop two columns with the save button in view; "share with ..." sends one
   entry's note (and closeness/desire) sealed to one chosen partner, through the relay
   or as a file/QR, never in a snapshot; received ones show on that partner's people
   card behind the diary PIN-free label "for you only". WHY: diary requirement, backlog
   P3 "diary entry shared to one partner", voice "share one note with the partner".
   Keeps: diary stays encrypted, never in stats/city/journal/child views; sharing is
   per entry and explicit. Built: relay only (a file/QR hand-over of one note is left out, the relay carries sealed talk blobs); drop scales are `DropScale.svelte`. Files: `Intimate.svelte`, `domain/intimate.ts`,
   `data/talks.ts`, `sync/*`, `People.svelte`, locales. Check: e2e diary share.
8. [x] **Focus backlog** - relay devices idle for 90 days are forgotten (`feeltuner-server` migration 002, tested); diary to one partner (in 7). Relay push in a real browser: headless Chromium reports the notification permission denied even when granted, so only the denied path was seen (clear message, no crash); delivery through a real push service stays a manual check and its backlog line stays.

Rejected
- Daily question decks (Paired, Agape): a content treadmill that repeats and nags when
  unanswered; not the brief.
- Both-must-tap desire reveal (Couplewink): turns the private diary into a game about
  sex and pressures disclosure; the diary stays private by default.
- A "love tank" percentage: a score of a partner invites judging; needs stay chips.
- Couple streaks and shared goals: guilt mechanics.
- In-app chat: duplicates messengers; the relay carries only short sealed signals.
- A shared touch signal for long distance: playful, but a new channel; weigh in round 5.

## Re-audit (2026-12-16, Playwright, 390x844 and 1440x900)

| Row | Now |
|---|---|
| Check-in share | met: after body and area steps a "Who sees this?" step shows once someone is paired (e2e relay) |
| Reaching my people, help call, relay without a tap | met (decisions 1-3, e2e) |
| Needs about now, neutral Slovak, honest privacy | met |
| Diary content | met: five-drop scales as before/after pairs, edit, confirmed delete, closeness/desire drops in the list |
| Diary note to one partner | met through the relay; file/QR hand-over of one note left out |
| Desktop diary | met: two columns, save button at y=557 of 900, no horizontal overflow at 390 or 1440 |
| Relay push in a real browser | not verifiable headless (see 8) |

Second view (Opus review of the diary note): fixed - a note needs a chosen person and a separate "Send to" tap, no double send, hand-overs of snapshots run in order so a revoked share cannot be overtaken. Accepted: the relay's talk route wakes the partner with the generic "wants to talk" push (server change out of scope); the receiver's copy of a note sits in the people store without the diary PIN (the spec's "a note just for you").
