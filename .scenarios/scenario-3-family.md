# S4 - Does one shared family phone keep kids, a parent and a guest apart?

Written 2026-12-16 against main at 44ab0fc.

## Purpose and when to run

Answers one question: can one phone carry a parent (owner, with a PIN), two children
(Ema, about 6, and Tomáš, about 10) and a grandparent trying the app as a guest over
four simulated days, so that each child logs alone in kid mode in a child's words, the
parent logs for them in two taps, the guest reaches nothing but its own demo data and
language, and no child reaches the owner's journal or the intimate diary - while a
language switch mid-week keeps all history readable?
`scenario-1-week.md` (S2) covers one child logged by a parent and a short kid mode
check; `scenario-2-couple.md` (S3) covers two phones. This one covers one device shared
by several people: profile isolation, kid mode as the children's own app, the guest,
the PIN lockout and the parent reading the children's state.

Re-run after changes to profiles, the PIN or its lockout, guest mode, kid mode, the kid
body figure, the profile switcher, the children's drops on home, what-now, the city, or
the language switch, and before each release.

Not destructive: one fresh browser context, discarded afterwards. No relay needed.
Fictional people and data only. Never opts in to the AI model download.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | A production build of this commit is served locally without 404 on assets, and no stale service worker serves older files | open the start page in a fresh context at 390x844, read console and network | - |

Leaves behind: nothing.

Simulated time: the context runs on the browser clock (`page.clock`), moved moment by
moment over Monday-Thursday of one week; 2-4 moments a day per person at seeded random
hours (07:00-21:00 for the children, 06:00-23:00 for the parent). Where a lockout needs
real waiting, the clock is moved forward instead. Seed and times go into the run log.

## Phases

### P01 - Setting up the family phone (15 min)
- S1: The parent (Jana) sets up the phone in Slovak, names the own profile, sets a PIN,
  adds two child profiles with nicknames (Ema, Tomáš).
- A01: Choosing the PIN says plainly that a forgotten PIN cannot be recovered; adding
  the first child suggests the owner PIN (or, with one set, does not nag).
- A02: Home names the profile in use and opens the switcher; home shows both children's
  drops; the children's profiles open in kid mode with no way to turn kid mode off
  from inside them.

### P02 - Day 1, kids alone (20 min)
- S1: Ema (6) opens her profile from the switcher and logs alone twice (morning:
  happy before school; evening: scared of the dark) through the friendly drop
  questions and the kid body figure. Tomáš (10) logs once (angry after a match).
- A03: Every text a child reads (questions, answers, pool and feeling names, body and
  need lines, save confirmations) is in a child's words, Slovak, no adult family name,
  no raw key; the body figure is the kids' drop-character style.
- A04: Each save gives a visible liquid response (the drop takes the feeling's color,
  no jump or blank frame) and a child-sized reward (sticker), not an adult statistic.
- A05: From a child profile there is no path to the owner's journal, the intimate
  diary, settings beyond what a child may change, export, or the other child's
  entries; leaving the child profile for the owner asks for the owner PIN.

### P03 - Day 2, parent logs for the kids quickly (15 min)
- S1: From the owner profile, Jana logs for Ema (sad, missed a friend) and for Tomáš
  (proud of a test) from home's children's drops, without switching profile; she logs
  her own tired moment.
- A06: Logging for a child takes at most 10 s and 2 taps to reach the child's log;
  the entry lands in the child's profile (visible when the child opens it), not in
  Jana's journal; Jana's own entry stays out of both children's profiles.

### P04 - Day 2 evening, the grandparent as a guest (20 min)
- S1: Jana starts guest mode for the grandparent (Viera), who tries tune, quick log,
  the city and the journal, and switches the language to English and back.
- A07: The guest sees a fresh demo profile with fictional sample data; none of Jana's,
  Ema's or Tomáš's entries, names or drops appear anywhere (home, journal, city,
  stats, people, search).
- A08: The guest cannot reach other profiles, export, import, data deletion, pairing
  or any setting beyond language (no control, no route that works when typed).
- A09: Leaving the guest asks for the owner PIN; a wrong PIN keeps the guest in;
  after leaving, the guest's entries are gone (a new guest starts fresh again) and the
  family's data is unchanged.

### P05 - Day 3, wrong PINs and locked doors (15 min)
- S1: Tomáš, in his profile, tries to switch to Jana's profile and to open the
  intimate diary with guessed PINs, several times in a row.
- A10: After the free tries the PIN entry locks out for a stated time, the lockout
  grows with further misses, survives a reload, and the right PIN after it works.
- A11: No wrong PIN opens anything; the diary and Jana's journal are unreachable from
  a child profile by any visible control or a typed route.

### P06 - Day 3, language switch mid-week (10 min)
- S1: Jana switches the app to English, reads all three profiles' history, then back
  to Slovak; Tomáš logs once in English kid mode while it is English.
- A12: Every entry from days 1-3 reads in the current language (feeling names, areas,
  body marks, child words), nothing lost or left in the other language, no raw key;
  the English kid entry reads in Slovak afterwards.

### P07 - Day 4, the parent reads the kids (20 min)
- S1: Both kids log once more (Ema: angry at her brother; Tomáš: worried about a trip).
- S2: Jana opens what-now for Ema's latest feeling and for Tomáš's, and the kids' city
  story.
- A13: What-now for a child's feeling speaks to a parent helping a child of that age
  (not advice for the parent's own feeling) and fits the feeling.
- A14: The kids' city story tells each child's week in a child's words and holds only
  that child's entries (not the parent's, not the other child's, not the guest's).

## Close-out

Check A01-A14; collect console errors (expected: none) and failed requests (expected:
none). Close the context. Total budget about 2 h 10 min.

## Appendix (2026-12-16, orientation only, expected to go stale)

- Routes seen: `#/` home, `#/tune`, `#/log` quick log, `#/journal`, `#/city`,
  `#/people`, `#/settings`, `#/intimate`.
- Preview: `npm run build`, then `npm run preview -- --port 4180 --strictPort`.
- Lockout: `lockoutMs` in `src/domain/profile.ts` (free tries, then 30 s doubling).
