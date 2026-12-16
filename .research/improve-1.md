# Improve round 1 - logging core

Focus: the Drop, Tune, quick log, body map, journal (edit, undo, pinned events).
Audit 2026-12-16 with the Playwright MCP on a fresh Slovak profile, 390x844 first,
then 1440x900. No earlier `improve-*` rounds exist.

## Audit

| Requirement | Rating | Reason |
|---|---|---|
| Drop docked, tap opens the liquid menu, labels readable | met | 8 items bud off in an arc at 390x844, labels do not touch |
| Drop refracts the page like rain on glass | met poorly | lens barely visible on the soft backdrop (backlog P2) |
| Home invites play without the menu | met poorly | home is text plus a few idle drops; owner asked for quick-add drops on home (backlog P1) |
| Tune: yes / no / maybe / don't know narrow the feeling, seen as liquid | met | pools grow and shrink per answer; 4 questions to a result |
| Tune: explaining texts so shades can be told apart | met poorly | the result shows bare names; the gloss appears only after saving ("A čo ďalej?") |
| Tune result readable | met poorly | the panel overflows by 2 px (horizontal scrollbar), unselected drops turn gray so their family is lost, no hint how many questions are left |
| Quick log in 2-3 taps, ~10 s | met | menu + tile = 2 taps, then optional body and area steps |
| Quick log: recent and frequent first | met poorly | a new profile sees "Tvoje obvyklé" (your usual) with no history; the list is not refreshed after a log |
| Intensity is the size of the drop | met poorly | quick log: drag up/down, invisible until tried; Tune: a plain range slider |
| Body map: one tap where, one tap how, attached to an entry | **missing (bug)** | quick log body marks are lost: the area step rewrites the entry from a stale copy with `body: []` (`AreaAfter` after `BodyAfter`, also in `KidLog`) |
| Body map logged alone | met poorly | "Telo teraz" still demands a feeling tile; acceptable (an entry needs a feeling), wording says so |
| Journal: entries, timeline, note, tag, share level | met | day groups, drop size by intensity, note preview, body figure |
| Journal edit | met poorly | the edit sheet cannot change life areas, body marks, body/need states or the time; a feeling logged late cannot be moved to when it happened |
| Undo | met | 5 s toast after quick log, Tune save and delete; deleted entries are soft-deleted |
| Pinned key events | met poorly | pinning prefills the event title with the feeling name ("Pokoj"); the entry row does not show it is pinned |
| Home "today" line | met poorly | repeats names ("Pokoj, Obavy, Pokoj, Pokoj, ...") |
| SK wording | met poorly | area "Ja sám" is masculine; the search placeholder example "nervózny" too |
| Desktop 1440x900 | met | long labels ("Znechutenie", "Prekvapenie") touch the tile edges |

Ease of use, readability, visual quality, urge to play (per screen, 1-5):
home 3/3/3/2, menu 4/4/4/4, quick log 4/3/3/3, body step 4/4/2/3, Tune questions
4/4/4/4, Tune result 3/2/3/4, save sheet 3/3/3/2, journal 4/3/3/2, edit sheet 2/3/3/1.

## User voices (accessed 2026-12-16 unless dated)

Naming and vocabulary
- Missing common words (grief, bittersweet, shame) and a wish to type own words - How We Feel, [reviews](https://justuseapp.com/en/app/1562706384/how-we-feel/reviews)
- Some words sit in the "wrong" pleasant group; red makes a feeling look bad - How We Feel, same source
- Search should know synonyms - How We Feel, same source
- Ask for an emotion wheel with sub-categories - Stoic, [feedback board](https://feedback.getstoic.com/31)
- Fuller labels help people who struggle to name feelings; an encyclopedia beats a bare wheel - How We Feel / [Animi](https://apps.apple.com/app/id6443638345)

Intensity and several feelings
- A second or mixed feeling in one check-in; the "+" for it is hard to find - How We Feel, reviews
- Conflicting moods average into "neutral"; more than 5 levels wanted - Daylio, [reviews](https://justuseapp.com/en/app/1194023242/daylio-journal/reviews)
- One entry a day overwrites the morning - eMoods, [dev.to, 2026-03-04](https://dev.to/mishravi2270/i-used-emoods-for-a-year-heres-what-i-was-still-missing-4dc4)
- Half steps (3.5) - Moodflow, [App Store](https://apps.apple.com/us/app/moodflow-year-in-pixels/id1450736806)

Speed and effort
- Too many options; logging took 10+ minutes and people skipped it - Bearable, [review](https://www.choosingtherapy.com/bearable-app-review/)
- A forced "reason" page needs an easy skip; fixed day slots do not fit - How We Feel, reviews
- Quick logging from a watch - Daylio, reviews

Context
- Tags leak to other entries of the day; each entry should stand alone - How We Feel, reviews
- See which activities come together - Daylio, reviews

Body
- "Where do you feel it" asked for; How We Feel shipped body sensations on iOS - [2025-06-23](https://howwefeel.substack.com/p/when-sensations-speak)

Editing and journal
- Change the time of a past entry, edit details after saving - How We Feel, reviews
- A day-reset hour for night owls - How We Feel / Daylio, reviews
- A separate note for a bad moment in a good day; flip through like a paper journal - Daylio, reviews
- Voice memos instead of typing - How We Feel / Daylio, reviews

Reminders and streaks
- Guilt-trip reminder wording and broken streaks - Daylio, [App Store](https://apps.apple.com/au/app/daylio-journal/id1194023242)
- Streak shame makes people quit - [habitdoom, 2026](https://habitdoom.com/blog/streak-anxiety-habit-trackers)

Privacy and data
- A lock on entries; doubt whether "on device" holds - How We Feel, reviews and [App Store](https://apps.apple.com/us/app/how-we-feel/id1562706384)
- Export of moods without private notes, for a clinician - Daylio / How We Feel, reviews

## Decision list

1. [x] **Body marks survive the quick log steps** - WHAT: the area step writes on top of
   the entry the body step saved. WHY: body map requirement; today the marks are lost
   (data loss). Keeps: nothing else changes. Files: `BodyAfter.svelte`,
   `AreaAfter.svelte`, `QuickLog.svelte`, `KidLog.svelte`. Check: e2e quick log body +
   area, then the journal row shows the figure.
2. [x] **The edit sheet edits the whole entry** - WHAT: time (date and hour, not in the
   future), body/need states, life areas and body marks are editable in the journal.
   WHY: journal edit requirement; voices "change the time", "edit after saving".
   Keeps: undo of the save, local only, rewards stay derived. Files:
   `EntrySheet.svelte`, `Journal.svelte`, locales. Check: e2e edit time + area.
3. [x] **Tune result explains before it saves** - WHAT: the chosen candidate's short
   gloss under the drops; unselected drops keep a muted family tint; the panel has no
   horizontal overflow; the question view shows a quiet step count. WHY: "explaining
   texts so shades can be told apart", voices on fuller labels. Keeps: same answers,
   same engine. Files: `Tune.svelte`, locales. Check: audit row at 390x844.
4. [x] **Quick log tells the truth and shows strength** - WHAT: "Na začiatok" / "To start"
   until there is history, the list refreshes after a log, the tile under a finger
   grows with intensity and shows "n/5". WHY: quick log and "intensity is size".
   Files: `QuickLog.svelte`, locales. Check: unit test for the heading choice is not
   needed (view logic); audit row.
5. [x] **Pinned events read as pinned** - WHAT: pinning prefills the title from the
   entry's tag (empty otherwise); a pinned entry row shows the pin. WHY: pinned key
   events requirement. Files: `Journal.svelte`. Check: e2e pin.
6. [x] **Home today line counts, not repeats** - WHAT: "Dnes: Pokoj 3x, Obavy 2x" in
   order of first log. WHY: readability. Files: `Home.svelte`, `domain/journal.ts`
   (pure, unit test).
7. [x] **Neutral Slovak in logging** - WHAT: "Ja sám" -> "Ja", placeholder
   "obavy, pokoj, nervozita...". WHY: Slovak written natively, readers of any gender.
   Files: `sk.json`.
8. [x] **Focus backlog, small part** - dock menu labels at 360x740, `drop.spec` flake.

The liquid part of the focus backlog (owner P1: brighter field, smaller dock drop,
quick-add drops on home, size/shape variation; P2 Drop refraction; P3 merged pool
desaturation) is one visual unit judged in `#/lab`: plan `18b-liquid-home.md`.

Rejected
- Own emotion words: entries store concept ids so history and charts never break; the
  free tag and "other" area cover it.
- Recolouring a feeling: colours carry the family; a feeling is never "bad".
- Voice memos: audio is heavy local data and hard to keep private on a shared device.
- Day-reset hour: rewards, city and stats all count calendar days; weigh it in round 5
  (whole app), not in logging alone.
- More than 5 intensity steps: size must stay readable as liquid; 5 sizes is the limit.

## Re-check after step 2 (2026-12-16)

Playwright MCP: Tune result has no horizontal overflow at 390 px (375 px client = scroll width); dock menu at 360x740 has no touching labels (label placer got more spots); body marks survive the area step (e2e `body.spec.ts`); edit sheet changes time and area (e2e `journal.spec.ts`). Not done: richer drag affordance for intensity in Tune (a range slider stays, size feedback exists).
