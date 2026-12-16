# Improve round 3 - insight and support

Focus: my city, stats and patterns, life areas (frequent `other` texts), body heat figure,
what-now advice, support scenarios, on-device AI suggestions. Audit 2026-12-16 with the
Playwright MCP on the dev server, Slovak, 60 fictional days seeded (storm with work and
`other` texts, lowlands at home, harbor with friends; body marks; tags), 390x844 first,
then 1440x900. Rounds 1 (`improve-1.md`, logging) and 2 (`improve-2.md`, partner) touched
none of these screens except the neutral `for_close` texts; nothing here undoes them.

## Audit

| Requirement | Rating | Reason |
|---|---|---|
| My city: districts from recent entries, the drop where I live, moves as events, scrubber | met | liquid districts read at a glance, "Teraz si v: Prístav", last move with date, scrubber and play; e2e `city.spec.ts` |
| City light: each logged day lights a window in the district that led it (product principle) | **missing** | lights are only a list in the collection; the map shows no light (backlog P3) |
| District sheet tells me about my time there | met poorly | description and next stops only; nothing about when I lived there or which feelings and areas led me there |
| Stats over long time | met poorly | four charts and a table, but no plain sentence says what they mean; a person must read stacked areas and a weekly average to find a pattern (voices 1-3) |
| Feelings per life area over time (emotion model) | met poorly | dense rows "záznamov: 20, 69 % z tých s oblasťou" with an unlabeled mood bar; `other` and its texts never appear |
| Frequent `other` texts as a signal for new areas | **missing** | the texts are stored and never used; with no telemetry the signal can only act on the device |
| Body heat figure: where feelings live in the body over time | met poorly | one 110 px figure per family, colour only, no sensation, no count; "chest" vs "heart" cannot be told apart at that size |
| What now per feeling and district, steps by goal | met | tells / why / 2-3 steps, did-it-help taps, "usually helps", positive anchors; e2e `whatnow.spec.ts` |
| What now picks steps by area (work: recovery, boundary; partner: talk; self: self-care) | **missing** | areas only nudge scenario scores; the steps never name the area the entry came from |
| Support scenarios by rules, step runner | met | one to three cards with a reason line, three-step runner; reason "kde si býval(a)" is a slash form |
| On-device AI: opt-in, size shown, ids only, rules fallback | met | settings show runtime and size; no WebGPU headless, so the download path was not run (unit tests cover parse and fallback) |
| AI privacy wording | met poorly | settings say the model "sees only the feelings you chose and how strong they are", but the prompt also carries body marks, areas, the 14-day district and trend, frequent feelings and what helped - true data, understated |
| Slovak written natively, any reader | met poorly | 15 support steps and 5 advice texts use "(a)" forms ("povedal(a)", "pohol(a)") |
| Desktop 1440x900 | met poorly | patterns are one 44rem column on the left, two thirds of the screen empty (backlog P3); city is fine |

Ease of use, readability, visual quality, urge to play (1-5): city map 4/4/5/4, district
sheet 3/4/3/2, patterns 3/2/3/2, body heat 2/2/2/1, what-now 4/3/3/2, AI settings 3/3/3/2.

## User voices (accessed 2026-12-16 unless dated)

Stats and patterns
- "I just wish I could look at a larger period of time"; year in pixels "a little confusing" - Daylio, [reviews, 2026-11-05](https://justuseapp.com/en/app/1194023242/daylio-journal/reviews)
- Advanced stats unclear ("what do confidence and next day influence mean"), the stats screen cluttered - Daylio, same page
- Insights "even out about a month in"; logging every detail is too slow - Bearable, [reviews, 2026-10-07](https://justuseapp.com/en/app/1482581097/bearable-symptom-tracker/reviews)
- Personal stats locked behind payment, once free - Reflectly, [reviews, 2026-09-18](https://justuseapp.com/en/app/1241229134/reflectly/reviews)

Areas and causes
- A second tracker for what causes the mood, "not just the face scale" - Stoic, [reviews, 2026-11-16](https://justuseapp.com/en/app/1312926037/stoic-journal-mental-health/reviews)
- How often two activities occur together - Daylio, page above
- Tags miscategorised as negative because of the day's rating - Finch, [reviews, 2026-11-18](https://justuseapp.com/en/app/1528595748/finch-self-care-pet/reviews)
- Own words for feelings; a forced "reason" step feels like data mining - How We Feel, [reviews, 2026-09-16](https://justuseapp.com/en/app/1562706384/how-we-feel/reviews)

Body
- Sensations linked to specific emotions, and ways to regulate each sensation; asked for Android - How We Feel, [Substack comments, 2025-06 to 2026-03](https://howwefeel.substack.com/p/when-sensations-speak)
- Several feelings per entry "and where each is felt" - How We Feel, page above
- The sensation scan valued as a daily check-in, "not a crisis tool" - same Substack

Advice and what now
- The bot "answers nearly every concern by suggesting meditation" - Wysa, [reviews, 2026-10-09](https://justuseapp.com/en/app/1166585565/wysa-mental-wellbeing-ai/reviews)
- More varied tools, not the same response - Wysa, same page
- Suggestions tied to what was written, breathing exercises - Reflectly, page above
- First meditations were "about things they're trying to do less of" - How We Feel, page above

AI
- AI "very judgmental" and "contradicting"; an old topic keeps resurfacing - Rosebud, [reviews, 2026-12-04](https://justuseapp.com/en/app/6451135127/rosebud-ai-journal-diary/reviews)
- Yes/no questions feel "market-driven", wants clarity on data use - Stoic, page above
- People hesitate with AI journaling because they do not want thoughts in the cloud; want "what leaves your device" said plainly - Dottie thread on Product Hunt (search summary only)

Guilt and privacy
- "No streaks" praised; a daily prompt felt like toxic positivity - Finch, page above
- Constant upgrade prompts; constant notifications - Reflectly, How We Feel, pages above
- Export moods and areas without notes to share with a professional - Daylio and Finch, pages above
- Passcode lock is premium only - Bearable, [ChoosingTherapy, 2026-07-29](https://www.choosingtherapy.com/bearable-app-review/)

## Decision list

1. [x] **What I notice** - WHAT: the top of Patterns shows up to three plain sentences
   found by rules in the last 90 days, each only with enough entries behind it (at least
   5 for the pattern, shown as "n of m"): the life area most often with unpleasant
   feelings and the one most often with pleasant ones, the body place and sensation
   that most often comes with a family, the steps that were tapped "helped" most for a
   frequent feeling, and the part of the day that is harder (morning / afternoon /
   evening / night) when the difference is clear. Worded as noticing, never as cause
   ("Pri práci sa často objavuje hnev - 6 z 8 záznamov"). WHY: stats over long time met
   poorly; voices "advanced stats unclear", "what causes the mood", "insights after a
   month". Keeps: local, derived each time, no score, no guilt, no therapy claim; empty
   when there is too little. Files: new `src/domain/insights.ts` (+test), `Stats.svelte`,
   locales. Check: unit test; e2e city spec sees a sentence.
2. [x] **A body figure you can read** - WHAT: one larger front and back figure under
   "Kde pocity bývajú" with family chips (all feelings first, then each family with
   marks); the three hottest places are named with their most frequent sensation and
   count ("hrudník - stiahnuté, 10x"). WHY: body map requirement met poorly; voice
   "sensations linked to specific emotions". Keeps: same `bodyHeat` data, kid figure in
   kid mode, no new storage. Files: `Stats.svelte`, `domain/body.ts` (top sensation per
   region, +test), locales. Check: audit row at 390x844.
3. [x] **What now speaks to the area** - WHAT: when the entry has life areas, the steps
   start with one step for its first area (work: close the work day / say a boundary;
   partner: one sentence about me, not about you; kids: a minute of your own after; self:
   a kind act for yourself; health: rest the body first; money: one small concrete step;
   ... one native line per main area and per kid area, `unknown`/`other` get none). WHY:
   emotion-model "what-now picks steps by area" missing; voices "answers everything with
   meditation", "cookie-cutter advice". Keeps: reviewed texts only, no model text, same
   did-it-help taps per goal. Files: `WhatNow.svelte`, `domain/whatnow.ts` (area step
   pick, +test), locales `whatnow.area.<id>`. Check: unit test; e2e whatnow step.
4. [x] **Own areas from repeated `other` texts** - WHAT: an `other` text used 3+ times
   (case and spaces ignored) appears as its own chip at the front of the area picker,
   and Patterns lists it as its own area row ("Iné: dochádzanie"). No new global area
   this round: the app has no telemetry and the specced list already covers the common
   asks (commute = `travel`); the review rule stays for later rounds. WHY: spec "frequent
   `other` texts are a signal"; voices on own words and causes. Keeps: the text stays
   local, never shared, never sent to the model; entries still store `other` + text.
   Files: `domain/area.ts` (+test), `AreaChips.svelte`, `domain/stats.ts` (+test),
   `Stats.svelte`. Check: unit tests.
5. [x] **City lights and my time in a district** - WHAT: each logged day lights a small
   window inside the district that led that day (the newest brightest, at most the last
   60 days, placed by date so they never move); the district sheet adds "Tvoj čas tu"
   (neutral wording): days here in the last 90 days, the last visit, and the feelings and
   areas that most often led here. WHY: product principle city light (backlog P3), the
   district sheet met poorly. Keeps: derived from entries every time, reduced motion
   still shows them, no counts of missed days. Files: `City.svelte`, `domain/rewards.ts`
   or `districts.ts` (+test), locales. Check: e2e city spec counts lights.
6. [x] **Patterns on desktop** - WHAT: from 1024 px the patterns lay out in a two-column
   grid (noticing and charts left, body and areas right). WHY: backlog P3, desktop met
   poorly. Files: `Stats.svelte`. Check: 1440x900 screenshot, no overflow at 390.
7. [x] **Honest AI wording and neutral Slovak** - WHAT: AI settings list exactly what the
   model reads (feelings and strength, body places, life areas, the two-week district
   and trend, frequent feelings, what helped) and what it never reads (notes, tags,
   `other` texts), and that nothing leaves the device; the 20 Slovak "(a)" forms in
   support and advice rewritten neutrally. WHY: AI privacy met poorly, voices "what
   leaves your device", "clarity on data use"; Slovak native for any reader. Files:
   `en.json`, `sk.json`. Check: grep `(a)` in support/advice keys is empty.

Focus backlog taken into step 2: "City light not drawn in the city" (decision 5) and
"City stats desktop layout" (decision 6); both lines leave `BACKLOG.md` when done.

Re-audit after implementation (2026-12-16), Playwright MCP on seeded fictional entries,
Slovak UI, 390x844 then 1440x900: city light met (59 lights on the map); district sheet
met ("Tvoj cas tu", days, last date, what accompanied it); stats met (noticing sentences
with "n z m" counts and the five-entry floor, own area "Ine: Moje macky"); body figure
met (sensation and count per place); desktop met (two 616 px columns, no overflow);
Slovak met (no "(a)" forms left in `src`). Not run: the AI model download (no WebGPU
headless; unit tests cover parse and fallback).

Rejected
- AI-written reflections or chat (Rosebud, Day One Gold): a model never writes text the
  user sees (`ai-support.md`); voices find it judgmental and want thoughts off the cloud.
- Correlation numbers with confidence values (Daylio advanced stats): unclear to readers;
  plain "n of m" sentences instead.
- A year-in-pixels grid: a form-like chart; the dew drop shelf and the city scrubber
  already show a year.
- Health data import (steps, sleep): external data, not available to a local web app.
- Export without notes for a professional: export is round 5 (whole app), not insight.
- Meditation audio library: heavy content, drifts toward therapy claims.
- Weekday pattern: few people log every weekday; with the 5-entry floor it would rarely
  speak, and the time-of-day sentence covers rhythm.
