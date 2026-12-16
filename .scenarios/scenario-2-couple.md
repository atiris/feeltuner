# S3 - Does FeelTuner carry a paired couple through a conflict, distance and repair?

Written 2026-12-16 against main at 8ba7740.

## Purpose and when to run

Answers one question: can two paired adults - Lena (English) and Marek (Slovak), each on
their own phone - log for five simulated days through a conflict (day 2), distance
(day 3) and repair (days 4-5), with share levels that change over time, a help call,
talk requests both ways, "what can we do from our position" advice, an intimate diary
with exactly one entry shared on purpose, and the body map under stress - so that each
partner sees exactly what the other's share level allows at that moment, nothing more?
`scenario-1-week.md` (S2) covers one owner's week with children and one talk topic;
this one covers two people over time: the share levels, the help call, the answers both
ways and the receiving side's advice.

Re-run after changes to share levels, snapshots, the relay, pairing, people/talk/help,
needs, advice, the intimate diary or the body map, and before each release.

Not destructive: two fresh browser contexts, discarded afterwards; a throwaway relay
database. Fictional people and data only. Never opts in to the AI model download.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | A production build of this commit is served locally without 404 on assets, and no stale service worker serves older files | open the start page in a fresh context at 390x844, read console and network | - |
| G2 | The private relay `../feeltuner-server` starts locally with a throwaway database and answers `/healthz` | one request to `/healthz` | - |

Leaves behind: nothing.

Simulated time: both contexts run on the browser clock (`page.clock`), moved together
moment by moment over Monday-Friday of one week, 2-4 moments a day per person at seeded
random hours (07:00-23:00). Where the relay needs real time (its expiry, the one-minute
pull), the clock may run in real time for that moment. Seed and times go into the run log.

## Phases

### P01 - Two phones, two languages, one pairing (15 min)
- S1: Lena sets up her phone in English, Marek his in Slovak; each names the own profile and sets a PIN.
- S2: Both turn the relay on and pair by exchanging codes as files.
- A01: Each sees the other among people by name, with nothing shared yet ("nothing yet" or equal), and every visible text is in the person's own language.
- A02: Before pairing, neither quick log nor tune offers share choices; after pairing they do.

### P02 - Day 1, calm, everything private (10 min)
- S1: Both log 2-3 moments (tune and quick log), share level left at its default.
- A03: The default share level is private; the partner's view of the other stays empty: no district, no feeling, no note, no "new state" notice.

### P03 - Day 2, conflict (20 min)
- S1: Marek logs anger after an argument with the area partner and a body mark on the chest, shared at the district level; later hurt with a mark on the stomach, at the feeling level.
- S2: Lena logs sadness and fear about the argument, with a fictional note, at the full level, flagged "let's talk about this".
- S3: Marek sets "what helps me now" to space; Lena sets being heard, then reassurance.
- A04: Lena sees, for Marek's first entry, only the district change (no feeling name, no intensity, no note, no body); for the second, the feeling and intensity but no note and no body mark.
- A05: Marek sees Lena's feelings, note and talk flag, and a talk notice on home; Lena's view of Marek's "space" says that space is not rejection.
- A06: Each save gives a visible liquid response (the drop takes the feeling's color, no jump or blank frame); a quick log takes at most 10 s.

### P04 - Day 3, distance (15 min)
- S1: Marek logs few, private-only moments; Lena asks him to talk ("what happened on Tuesday"); he answers "not now".
- S2: In the evening Lena, overwhelmed, sends a help call; Marek answers it.
- A07: The talk request and the help call reach Marek on home with the app open and after reopening it; Lena sees "not now" and the help call's answer; nothing of Marek's private entries reaches Lena.

### P05 - Day 4, first repair (15 min)
- S1: Marek changes his default share level to feeling, logs relief and longing; asks Lena to talk ("I want to fix Tuesday"); she answers "later today", then "now" for a second request.
- S2: Both set new needs: Marek words and time together, Lena touch and reassurance.
- A08: Lena's view of Marek shows the new feelings but nothing from before the level change; each side sees the other's answer; the receiving side's "what can we do from our position" advice fits the other's current shared state and needs (it names the need or an alternative, never advice for a state the partner did not share).
- A09: A needs status older than a day is not shown as current to the partner.

### P06 - Intimate diary on both sides (15 min)
- S1: Each writes two diary entries (closeness, desire, what happened, mood and energy before/after, fictional notes with marker words); each shares exactly one entry with the partner on purpose.
- A10: The receiver sees only the shared entry's note, closeness and desire, as a note just for them; the other entry's marker words appear nowhere on the partner's side, in snapshots, stats, the city, the journal or the plain export.

### P07 - Day 5, repair holds; full sharing (15 min)
- S1: Both log calm, connected moments at the full level with notes; Lena logs a light chest mark (relief).
- A11: The partner sees feelings with notes; the shared history reads as one consistent story over days 2-5 (no entry shown at a level higher than it was saved with).

### P08 - Body map and stats afterwards (10 min)
- S1: Each opens the stats for the week.
- A12: Marek's stats show the chest and stomach marks from day 2 on one readable figure, tied to anger and hurt; partner shows as its own cause; stats never show the diary; the partner's stats are not reachable from the other phone.

### P09 - Language check (10 min)
- S1: Read people, talk, help and advice texts in both languages on each phone (switch and back).
- A13: English and Slovak say the same things (no meaning lost, no leftover of the other language, no raw key); a Slovak message from Marek reads naturally in Lena's English interface where it is app text.

## Close-out

Check A01-A13; collect console errors (expected: none) and failed requests (expected:
only the relay's own calls). Close both contexts, stop the relay. Total budget about
2 h 10 min.

## Appendix (2026-12-16, orientation only, expected to go stale)

- Routes seen: `#/` home, `#/tune`, `#/log` quick log, `#/journal`, `#/city`,
  `#/people`, `#/settings`, `#/intimate`.
- Relay locally: in `../feeltuner-server`, `PORT=8795 DB_PATH=<scratch> node --env-file
  .env src/main.ts`; preview with `npm run preview -- --port 4180 --strictPort`.
- Pairing by files: e2e `e2e/relay.spec.ts` saves and loads the "my code" file.
