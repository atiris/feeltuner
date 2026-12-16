# S2 - Does FeelTuner carry a parent with a partner and two kids through a real week?

Written 2026-12-16 against main at c0432ee.

## Purpose and when to run

Answers one question: can a left-handed Slovak adult use the app for seven days at
random times - own feelings with blends, quick logs, body marks, life areas, notes and a
pinned key event; two children (one using a kid profile alone, one logged by the
parent); feelings toward the partner; a PIN-locked intimate diary; "what helps me now"
in changing situations; and a talk topic answered by the paired partner - with the
stats telling work apart from partner and inner causes, and the intimate diary never
leaking? `first-week.md` (S1) checks one pass over every feature in English; this one
checks a week of use, Slovak first, two people and privacy across views.

Re-run after changes to tune, quick log, areas, stats, profiles and kid mode, the
intimate diary, needs, people/talk or the relay, and before each release.

Not destructive: two fresh browser contexts (owner, partner), discarded afterwards; a
throwaway relay database. Fictional people and data only (owner "Mira", partner "Tomas",
children "Ema" (kid profile) and "Samko" (logged by the parent)). Never opts in to the AI
model download.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | A production build of this commit is served locally (`npm run build`, `npm run preview`) without 404 on assets, and no stale service worker serves older files | open the start page in a fresh context at 390x844, read console and network | - |
| G2 | The private relay `../feeltuner-server` starts locally with its `.env` (compose, or `node --env-file .env src/main.ts` with a throwaway `DB_PATH`) and answers `/healthz` | one request to `/healthz` | - |

Leaves behind: nothing; both contexts and the relay database are discarded.

Simulated time: the browser clock is moved (`page.clock`) day by day; days are Monday
to Sunday of one week, 3-6 moments a day at seeded random hours (07:00-23:00). Seed and
the generated times go into the run log, so a re-run can repeat them.

## Phases

### P01 - First run as a left-handed Slovak owner (10 min)
- S1: In a fresh phone-sized context, go through the introduction choosing Slovak and the left hand; name the own profile "Mira".
- A01: After the introduction everything visible on home, tune, journal and settings is Slovak with correct diacritics; no English leftover or raw key.
- A02: Primary controls sit on the left side; the drop reacts to a touch (the liquid moves, no frozen frame).

### P02 - Family set-up (10 min)
- S1: Set an owner PIN; add a child profile "Ema" meant to use the app herself (kid mode) and a child "Samko" the parent logs for.
- A03: Home shows both children's drops and names the profile in use; the PIN choice says a forgotten PIN cannot be recovered.

### P03 - Monday to Wednesday: a hard week at work (25 min)
- S1: Each simulated moment: tune a feeling (at least one blend a day) or quick-log one by a word; most carry a life area (work on weekdays, home, kids, partner, self), some a body mark and a fictional note.
- S2: On Tuesday, pin the moment "the reorganization meeting" as a key event.
- S3: Once a day log a feeling about the partner (area partner, sometimes with needs).
- A04: A quick log by a word, from home to saved, takes at most 10 s and about 5 taps.
- A05: The journal lists every moment at its simulated day and time, newest first, with its name (or blend), area, note and body mark; the pinned event shows its pin on the timeline.
- A06: Each save gives a visible liquid response (the drop takes the feeling's color, no jump or blank frame).

### P04 - The children (15 min)
- S1: Switch to Ema's kid profile and let her log two feelings in her own flow (kid words, body, school/friends); return to the owner behind the PIN.
- S2: From the owner's home, log a feeling for Samko in two taps from his drop.
- A07: Ema's flow uses only kid words (no adult family names); her entries and Samko's belong to their profiles only; the owner's journal and stats show none of them; Ema cannot reach the owner's journal, diary or settings without the PIN.

### P05 - Intimate diary (15 min)
- S1: Open the diary behind the owner PIN and write three entries on different days: closeness, desire, whether there was sex, mood and energy before and after, a fictional note.
- A08: The diary needs the PIN every time it is opened after leaving it.
- A09: No diary value or note appears in stats, the city, the journal, a child's or guest's view, a snapshot for the partner, or the plain export (search the exported file for the notes' words).

### P06 - What helps me now (10 min)
- S1: Set "what helps me now" three times in different situations: after a conflict (to be heard, then reassurance), a tired evening (help, space), a good day (time together, touch), each with a short note.
- A10: The status always shows its age; an alternative need is offered next to the chosen one; the partner sees only the current one and its age, and a status older than a day is not sent.

### P07 - Thursday to Sunday (25 min)
- S1: Keep logging as in P03 at random times, the work load easing on Friday and a good weekend at home.
- A11: Stats over the week separate the causes: work leads the unpleasant feelings, partner and self/inner causes show as their own rows with their own leading feelings; body marks gather on one readable figure; the week's drop/jar reflects the logged days.

### P08 - Partner and a talk topic (20 min)
- S1: In a second phone-sized context set up the partner "Tomas" (English is fine), turn the relay on in both, pair by exchanging codes as files.
- S2: The owner asks to talk about a topic ("weekend plans with the kids"); the partner, with the app open and also after reopening it, learns of it, answers, and the owner sees the answer.
- S3: The same topic travels once more by the file path (owner saves a snapshot or talk file, partner opens it) with the relay off.
- A12: The partner sees the talk request on home and among people (notification or in-app notice), the owner sees the answer in both paths; the partner sees the owner's shared state but none of the diary.

### P09 - Language and export (10 min)
- S1: Switch to English, read home, journal, stats and people; switch back. Export plain data and an encrypted backup.
- A13: English and Slovak say the same things (no meaning lost, no leftover of the other language); the plain export holds the week's entries but no diary content; the encrypted backup asks for a password.

## Close-out

Check A01-A13; collect console errors (expected: none) and failed requests (expected:
only the relay's own calls when on). Close both contexts, stop the relay. Total budget
about 2 h 20 min.

## Appendix (2026-12-16, orientation only, expected to go stale)

- Routes seen: `#/` home, `#/tune`, `#/log` quick log, `#/journal`, `#/city` (stats live there), `#/people`,
  `#/settings`, `#/intimate`.
- The e2e `e2e/relay.spec.ts` starts the relay with `node --env-file .env src/main.ts`
  and pairs two contexts by saving and loading the "my code" file.
