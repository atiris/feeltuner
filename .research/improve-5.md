# Improve round 5 - whole app cohesion

Focus: navigation, liquid feel and motion, performance on weak phones, accessibility,
offline and PWA install, reminders without guilt, data ownership, desktop. Audit
2026-12-16 on the production build (`vite preview`) with the Playwright MCP and probe
scripts (axe, slow 4G + 4x CPU, idle main-thread time, offline reload), Slovak UI,
390x844, then 1440x900. Rounds 1-4 (`improve-1.md` to `improve-4.md`) are read; nothing
below undoes them.

Focus entries taken from `BACKLOG.md`: "Mobile Lighthouse performance" (decision 5) and
"Reminder through the relay" (rejected below, line deleted in step 2).

## Audit

| Requirement | Rating | Reason |
|---|---|---|
| Navigation: every view reachable from the drop menu | met | 8 buds in a quarter arc, labels placed apart, arrow keys and Esc work |
| Navigation: a way back home | **missing** | no Home bud, no home link; only the browser back gesture, which an installed iOS app does not have; home holds the children's drops, talk and help calls |
| Navigation: screen reader hears where it landed | met poorly | after a menu pick focus stays on the hidden bud, the document title is "FeelTuner" on every view |
| Liquid feel: navigation pours | met | the chosen bud floods the screen and drains (2 x 420 ms), reduced motion skips it |
| Liquid feel: rest | met | idle main thread 3-8 % on every view (low tier, software GL); rendering rests when nothing moves |
| Weak phones: first start | met poorly | the main chunk is 485 kB (163 kB gzip); 275 kB of it are both language files though one is used; slow 4G + 4x CPU: first UI at 3.6 s uncompressed, long tasks 172/97/51 ms; the page is blank until the JS runs (backlog: LCP 4.1 s) |
| Weak phones: warm start | met | 0.36 s to first UI from the service worker cache |
| Weak phones: tiers | met | 2 GB or 2 cores start `low`, probe picks the rest, reduced motion is `static` |
| Accessibility: axe, all impacts | met poorly | 9 views clean; Tune and Sandbox have no `main` landmark (moderate, `landmark-one-main`, `region`) |
| Accessibility: 44 px targets | met poorly | city "?" help link 26x26; the liquid toggles' visible switch 58x32 |
| Accessibility: 200 % text | met | the quick log keeps 390 px width, no horizontal scroll |
| Offline | met | after one visit the service worker serves home, city, help, settings and Tune with the network off |
| Install as an app (brief: installable on the phone) | **missing** | no install button and no words on how; the app never says that installing protects the journal and lets reminders come while closed |
| Reminder without guilt | met | off by default, per profile, only on a day without a drop, "Aký je dnešok? Stačí jedna kvapka.", no name, no count of missed days |
| Data: export and import | met | encrypted file, plain JSON, merge by id, the diary only with a separate confirmation |
| Data: the journal stays (local only) | met poorly | no `navigator.storage.persist()`: the browser may evict the only copy (Safari after 7 days without a visit for a site that is not installed); nothing shows when the last backup was made |
| Data: delete everything | **missing** | only the intimate diary and the AI model can be wiped; no way to remove all data on this device from the app |
| Desktop 1440x900 | met poorly | views center at 845 px and read well; the drop is the only navigation, 1300 px from the content; the letter shortcuts (T, Q, J, C) exist but nothing shows them |

## User voices (accessed 2026-12-16 unless dated)

Why people stop
- A forced "reason" step made every check-in longer; stopped using it - How We Feel, [reviews](https://justuseapp.com/en/app/1562706384/how-we-feel/reviews)
- Logging late at night with a dated UI made the data patchy - eMoods, [dev.to](https://dev.to/mishravi2270/i-used-emoods-for-a-year-heres-what-i-was-still-missing-4dc4) (written by a competitor's founder)
- Free app turned into a subscription; paid insights not needed for mild anxiety - Bearable, [ChoosingTherapy, 2024-06-06, updated 2026-07-29](https://www.choosingtherapy.com/bearable-app-review/)
- People avoid logging negative moods, track rarely, and want help reading their data - [interview study, JMIR Mental Health 2021](https://par.nsf.gov/biblio/10376298-understanding-peoples-use-perspectives-mood-tracking-apps-interview-study)
- Too many options, more than 10 minutes to log a day - Bearable, ChoosingTherapy above
- Stats screen cluttered, wants to hide sections; journal feed hard to skim - Daylio, [reviews](https://justuseapp.com/en/app/1194023242/daylio-journal/reviews)

Notifications and guilt
- Repeated evening reminders kept the phone busy, app deleted - Daylio, reviews above
- "Constant notifications", unusable - How We Feel, reviews above
- Weekly review notifications could not be turned off (fixed in 1.14.11, April 2025) - How We Feel, [App Store](https://apps.apple.com/ca/app/id1562706384)
- A 2:47 am "7-day streak" push caused panic instead of calm; repeated texts annoy - [Gleaner, 2025-09-26](https://jamaica-gleaner.com/article/art-leisure/20250928/when-mental-health-apps-become-worry-engines)
- "Irritating notifications" listed as a con - Reflectly, [TechRadar](https://www.techradar.com/reviews/reflectly)
- Counterpoint: a gentle nightly reminder is what kept some consistent - Daylio and How We Feel reviews above

Privacy and data ownership
- 25 Android mental health apps: all contact trackers their policy does not name; only 28 % offer in-app deletion, most need an email to the company; 80 % require an email first - [Help Net Security, 2026-05-08](https://www.helpnetsecurity.com/2026/05/08/android-mental-health-apps-privacy-risks/)
- 1,575 flaws in 10 audited apps, data other apps could read from local storage - [Kaspersky, 2026-03-10](https://www.kaspersky.com/blog/mental-health-apps-issues-2026/55395)
- Entries only on the phone: a dropped phone could lose a year; wants export and sync - How We Feel, reviews above
- Lost entries after reinstalling to free storage - How We Feel, reviews above
- Without a cloud or system backup data is probably lost; the developer cannot restore it - Daylio, [FAQ](https://faq.daylio.net/article/6-are-my-data-backed-up)
- Export only moods, not personal text, to show a clinician; CSV lacks the hour - Daylio, reviews above

Performance and accessibility
- Freezes, force quits, lag while tracking - Bearable, ChoosingTherapy above
- Emotion screen fades to black on an iPhone XR until a restart - How We Feel, reviews above
- Unlabeled controls, selection state not announced, mood list tedious with VoiceOver - Shmoody, [AppleVis](https://applevis.com/comment/187147)
- A harsh red makes mild feelings feel alarming - How We Feel, reviews above

Devices
- Asks for other platforms; an Apple Watch app for quick taps - How We Feel, Daylio reviews above
- Offline PWAs installable on desktop are a niche others fill (Jot, Sentispace, MoodHaven) - [GitHub, Jot](https://github.com/ostyn/jot)

Not found: Reddit threads (searches returned none), a complaint about an app being
evicted by the browser, an accessibility review of a web mood tracker.

## Decision list

Ranked; each keeps local first, no guilt mechanics, no therapy claims, liquid as the
interface, EN and SK written natively.

1. [x] **A way home, and knowing where you are.** WHAT: on every view but home the
   compact header shows a small home link (a drop and "Domov" / "Home", 44 px) top-left;
   after a route change focus moves to the view's heading and the document title becomes
   "Denník · FeelTuner". WHY: way home missing (installed iOS has no back), screen reader
   landing met poorly. Keeps: the drop stays the main navigation; no ninth bud (8 already
   fill the arc at 45 px spacing). Files: `App.svelte`, locales. Check: e2e journal -> home
   link -> home, title changes; MCP at 390x844 and 1440x900.
2. [x] **The journal stays on this phone.** WHAT: after the first saved entry the app asks
   the browser for persistent storage (`navigator.storage.persist()`, no prompt in most
   browsers); "Tvoje dáta" shows whether the storage is protected and the date of the last
   export ("Posledná záloha: 12. decembra" / "Zatiaľ žiadna záloha"), never a warning on
   home. WHY: data stays met poorly (eviction), voices "a dropped phone could lose a year",
   "data probably lost without a backup". Keeps: no nagging, nothing leaves the device.
   Files: `data/` (setting for the last export), `DataSettings.svelte`, a small persist
   helper, locales. Check: MCP, the line updates after an export.
3. [x] **Delete everything here.** WHAT: "Vymazať všetko v tomto zariadení" at the end of
   "Tvoje dáta" (owner only, owner PIN when set, a confirmation that names what goes:
   all profiles, journals, diary, pairings, settings, the AI model); it deletes the
   database and caches and reloads into the first run. WHY: delete missing; voice "only
   28 % offer in-app deletion". Keeps: owner only, so a child or guest cannot wipe.
   Files: `DataSettings.svelte`, `data/db.ts`, locales. Check: e2e log, delete all,
   first run shows, journal empty (the most important new path).
4. [x] **Install as an app.** WHAT: a settings section "FeelTuner ako aplikácia" with the
   browser's install prompt where offered (`beforeinstallprompt`), else short steps for
   iOS ("Zdieľať, potom Pridať na plochu") and other browsers; hidden once running
   installed; a help topic "Inštalácia a offline" (works offline, installing keeps the
   journal safer and lets the reminder come while closed). WHY: install missing (brief).
   Keeps: no banner on home, no repeated asking. Files: a small install state module,
   `Settings.svelte`, `Help.svelte` topics, locales. Check: MCP, the section shows steps.
5. [x] **A lighter start on weak phones.** WHAT: only the active language loads at start,
   the other on a switch; `index.html` carries a tiny static shell (background, app name)
   so the first paint is not blank while the JS loads. WHY: weak-phone first start met
   poorly, backlog "Mobile Lighthouse performance" (LCP waits for the JS). Keeps: offline
   (both files precached), EN and SK complete. Files: `i18n.svelte.ts`, `main.ts`,
   `index.html`. Check: build shows the main chunk about 135 kB smaller; unit tests;
   e2e language switch.
6. [x] **Desktop keys you can see.** WHAT: on a fine pointer the menu labels show their
   letter (T, Q, J, C) and the buds carry `aria-keyshortcuts`; help "Ako FeelTuner
   funguje" names the keys. WHY: desktop met poorly, shortcuts invisible. Files:
   `Dock.svelte`, locales. Check: MCP at 1440x900.
7. [x] **Small accessibility fixes.** WHAT: Tune and Sandbox render inside a `main`
   landmark; the city "?" link and the liquid toggles get a 44 px hit area. WHY: axe
   moderate findings, 44 px rule (`liquid-interaction.md`). Files: `App.svelte`,
   `HelpLink.svelte`, `LiquidToggle.svelte`. Check: the axe probe is clean at all impacts.

Rejected
- A ninth "Home" bud: 9 buds overlap in the quarter arc at 390 px; a second ring breaks
  one-handed reach. The header link (1) is enough with the system back.
- A reminder pushed by the relay (backlog): the server would keep a per-device daily
  schedule, and iOS must show every push, so "only on a day without a drop" could not
  hold; the local reminder plus install (4) is the honest limit.
- A backup warning on home or a reminder to export: it would be a guilt text; the date
  lives in "Tvoje dáta" only.
- Cloud sync between own devices: the paid server phase in `product.md`, not this round.
- A watch app or native desktop wrapper: the installable PWA covers desktop; a watch app
  is a native project.
- Streak freezes or weekly-review pushes others use: guilt mechanics.

## Implementation notes (2026-12-16)

All seven decisions shipped. Deviations: the liquid toggles already reach 44 px through a
pseudo-element hit area, so only the city "?" link got one; the persistent-storage request
runs at app start once the journal has an entry (not at the save itself); the reminder and
push texts moved to `src/content/notice.json` so the main chunk no longer holds a language
file (main chunk 485 kB to 226 kB, `en` and `sk` load as separate chunks, both precached).
Check: `npm run check`, 222 unit tests, 62 e2e (axe clean on every view) pass.
