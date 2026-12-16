# S5 - Does FeelTuner hold a month of real use, a day offline and a move to a new phone?

Written 2026-12-16 against main at ef39ca4.

## Purpose and when to run

Answers one question: can an adult use the app irregularly for 30 days - bursts, gaps
of several days, edits, a deleted and restored entry, a pinned event - with the city and
the stats telling a month that makes sense, keep logging while the phone is offline
(installed as an app) with the partner getting the state once it is back online, run one
full day on a weak phone without the liquid feeling broken, and then move everything to
a new phone through an encrypted backup, merging with entries already made there?
`scenario-1-week.md` (S2) and `scenario-2-couple.md` (S3) cover one week with a partner;
`scenario-3-family.md` (S4) covers one shared family phone. This one covers time and
devices: a long history, offline use, a weak device, backup and restore, the live site.

Re-run after changes to the journal (edit, delete, undo), the city or the stats over a
long range, the service worker or install, the relay outbox, backup and import, the
static tier or performance, and before each release.

Not destructive to anything kept: fresh browser contexts, discarded afterwards; a
throwaway relay database. P07 wipes the first phone's data on purpose (that context
only). P08 opens the live site in a fresh context, writes nothing to any server (the
relay stays off there) and keeps its data in that discarded context. Fictional people
and data only (owner "Lena", partner "Marek"). Never opts in to the AI model download.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | A production build of this commit is served locally without 404 on assets, and no stale service worker serves older files | open the start page in a fresh context at 390x844, read console and network | - |
| G2 | The private relay `../feeltuner-server` starts locally with its `.env` and a throwaway database, and answers `/healthz` | one request to `/healthz` | - |
| G3 | https://feeltuner.com answers (P08 only) | open it once | - |

Leaves behind: nothing; all contexts and the relay database are discarded.

Simulated time: the browser clock (`page.clock`) moves over 30 days starting Monday
2026-11-02, with seeded irregular days: bursts (4-6 moments a day), quiet days (1),
gaps of 3-5 days with nothing. Seed and times go into the run log. The relay's clock
follows the browser clock where its signatures need it.

## Phases

### P01 - A phone and a partner (15 min)
- S1: In a fresh phone-sized context, Lena goes through the introduction in English,
  sets a PIN; in a second context Marek (Slovak) does the same. Both turn the relay on
  and pair by exchanging codes as files.
- A01: Each sees the other among people; sharing defaults are stated before anything
  leaves the phone.

### P02 - Days 1-10: bursts and a gap (25 min)
- S1: Lena logs at seeded moments, quick logs by a word and tunes, most with a life
  area, some with body marks and notes, shared at the "feeling" level now and then.
  Days 4-7 have no entry.
- S2: On day 3 she pins "the move to a new flat" as a key event; on day 8 she edits an
  older entry (changes its intensity, area and note), deletes one by mistake and undoes
  the delete.
- A02: A quick log by a word, home to saved, takes at most 10 s and about 5 taps.
- A03: The journal lists every moment at its day and time, the gap shows as days
  without entries (not as an error or a guilt text); the edit shows everywhere the
  entry appears (journal, city, stats); the undone delete is back unchanged.
- A04: Each save gives a visible liquid response (the drop takes the feeling's color,
  no jump or blank frame).

### P03 - Day 11: installed and offline (20 min)
- S1: Lena installs the app (or the service worker takes over as installed), the phone
  goes offline, she reloads and logs three moments with share level "feeling" and
  updates "what helps me now"; later in the day the phone comes back online.
- A05: Offline the app opens from a reload, every view works, the saves succeed and say
  nothing alarming; no request is retried in a loop.
- A06: Back online, without Lena resending anything by hand, Marek receives her latest
  state (the offline feelings and the needs status) on his next check.

### P04 - Days 12-24: the month goes on (20 min)
- S1: As in P02, with a 4-day gap and a burst after it; work dominates one week, home
  and partner the next.
- A07: The city districts move with the logged weeks (the district map changes between
  week 1 and week 3); stats over the month separate the causes and do not count a
  deleted entry; the pinned event shows on the timeline at its day.

### P05 - Day 25: a weak phone (20 min)
- S1: The phone runs at 4x CPU throttle with the static tier for one full day: home,
  quick logs, a tune, the journal, the city, stats, settings.
- A08: Every view opens and answers taps; a quick log still takes at most 10 s; the
  drop still reacts to a touch and to a save (colour change), with no blank or frozen
  frame; no console error.

### P06 - Days 26-30 and the month read back (15 min)
- S1: Logging as before; then Lena reads the month in English and in Slovak.
- A09: Stats over 30 days show the month's leading feelings, areas and body places; the
  week views move with the days; EN and SK tell the same, no raw key.

### P07 - A new phone (25 min)
- S1: Lena exports an encrypted backup (with the diary when offered) and a plain export,
  then deletes everything on the old phone.
- S2: On a "new phone" (a fresh context) she sets up, logs two moments there, then
  imports the backup: first with a wrong password, then with the right one.
- A10: The wrong password is rejected with a clear message and changes nothing.
- A11: After the import the new phone holds every entry of the month (count matches the
  old journal), the edit and the pinned event, body marks, areas, notes and the needs
  status, plus the two entries made there; nothing doubled; the PIN works.
- A12: Paired people: the app either restores them or says plainly that pairing must be
  repeated on the new phone, and repeating it works; Marek receives the new phone's
  state afterwards.
- A13: The wiped old phone holds nothing (journal, people, settings back to first run).

### P08 - The live site (15 min)
- S1: In a fresh phone-sized context on https://feeltuner.com: introduction, two quick
  logs, a tune, the journal, the city, an encrypted backup and its import in another
  fresh context, offline reload.
- A14: The live site matches the local build in these flows; no console error, no
  request to anything but the site itself.

## Close-out

Check A01-A14; collect console errors (expected: none) and failed requests (expected:
only the relay's own calls when it is unreachable on purpose). Close all contexts, stop
the relay. Total budget about 2 h 35 min.

## Appendix (2026-12-16, orientation only, expected to go stale)

- Routes seen: `#/` home, `#/tune`, `#/log` quick log, `#/journal`, `#/city`,
  `#/people`, `#/settings`.
- Preview: `npm run build`, then `npm run preview -- --port 4180 --strictPort`.
- Relay with a clock that follows the browser: `PORT=8795 DB_PATH=<scratch>/relay.db node
  --import file:///<repo>/.playwright-mcp/relay-offset.mjs --env-file .env src/main.ts`
  in `../feeltuner-server`; `GET http://127.0.0.1:8796/?at=<browser ms>` sets the offset.
- Backup code: `src/data/backup.ts` (pairing keys are not extractable and stay on the
  device).
