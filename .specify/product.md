# FeelTuner - product

The owner's original brief is private (`temp/` here, `../brief/` once the umbrella
folder exists) and never enters the repository. This file is its distilled, binding
form. Read it before planning any feature.

## What FeelTuner is

A local-first, installable web app that helps a person (adult or child) **find the
precise name of what they feel**, **record it**, **see how they move over time**, and
**know what to do with it** - for themselves and for people close to them. It must be a
joy to touch: the whole experience is built from living liquid, not from buttons.

## Why the first version was rejected (do not repeat)

- It had no idea: plain button click-throughs, boring.
- The drop was a static SVG with an unnatural shape and edge; dragging felt wrong.
- There were no progressive questions that narrow a feeling down.
- It did not feel like the brief: no liquid mixing, no city, no play.

## Core experiences (all phase one)

The redesign of 2026-12-16 (`home-and-records.md`) replaces the separate intimate
diary; where the items below differ, it wins until plans 53-57 rewrite them.

1. **The Drop** - a small, round, refractive water droplet (like real rain on glass,
   no gravity sag), lightly tinted by the current mood, resting horizontally centred at
   the bottom above the safe area. Tap builds the quick menu (3.); dragging never changes
   his place, released he springs back (there is no left/right placement). Why: one
   centred place keeps the screen balanced and reachable with either thumb. Home above
   him is for logging a feeling at once (`home-and-records.md`, Home); **my city** (the
   district I am in now, `emotion-model.md` Districts) lives in the journal's city tab.
   In Misty's row sit four glass beads: search and filter on his left (each toggles
   its own floating sheet above the row), help (`#/help`) and the **menu** on his
   right. The menu drop stretches into a grouped drawer from the right
   (`home-and-records.md`, Menu): profile, record, my overview, close people,
   help me, settings (one item, `#/settings`), help and about. Why: Misty's
   tap is for logging, so the menu lives apart from him; a familiar grouped menu is
   found without learning. `#/me` is My profile (Môj profil, owner 2026-12-18: one page instead of About me and
   Edit profile). Its first section "Údaje o mne" / "About me" (owner, 2026-12-19): the colour bead and the name
   field in one row, under them "Režim aplikácie" / "App mode" with one short sentence and the Dospelák / Dieťa
   pills (not on a child's profile); then PIN, wishes, people, data and Fine-tuning (per-profile switches for partner sharing, life areas, the
   record sex, family mode, sound and reminders; each hides its UI when off). The journal has tabs Entries / Patterns / City
   (`#/journal`, `#/journal/stats`, `#/journal/city`). Reacts softly to the cursor on desktop. Kids mode: the same drop
   with eyes and a smile. The drop has a name and a character: **Misty** (the same
   name in English and Slovak, "on" in Slovak), an empathetic friend and explorer of
   emotions. The first run is his introduction: he gathers from drops in the feelings'
   colours in the middle of the screen, says who he is in a speech bubble, asks in
   which language to talk (changeable in a sheet) and on Continue settles at the
   bottom centre; a small Skip leaves the welcome at any time. He then asks
   which emotion vocabulary suits the owner, simple (the core feelings, good for
   children and teenagers) or complex (every feeling and its shades, with work and
   partner life), and the owner's required name (it renames the owner profile; a drop
   beside the name confirms it without closing the keyboard), offers restoring from the
   relay or a file as two quiet links, and offers the on-device AI (`ai-support.md`).
   Misty is also the hint: dragged onto any feeling (a drop in the sandbox, a
   home drop, a quick-log tile, a journal name) he opens its card - meaning, an
   example, how it differs from its neighbor, what it tells you - and floats home; a
   tap still selects the feeling, and the card offers to choose it where the view can.
   A focused feeling and `?` open the same card. The first time the sandbox opens he says so
   once in his bubble.
2. **Search in the composer** - when a person cannot name a feeling, the lupa drop opens
   a panel: progressive questions (yes / no / maybe / don't know) refine a vague feeling
   to a concrete one, with short explaining texts when shades are hard to tell apart; or
   plain-word filter chips (pleasant, calm, about me, past, alone ...) narrow the drops
   live. The found feeling is marked in the composer, ready to pour. Two poured
   feelings that form a known "crossroad" show its own meaning when confirmed in the sandbox.
3. **Composer** - the one way to log, on one screen over the faded view: a tap on Misty
   builds his quick menu of record kinds (he stays in his row), a pill opens the composer
   and Misty glides, full size, to the talk position (centred, a little below the middle)
   and he says each step in a speech bubble above him ("What do you feel?", the marked
   feeling's short meaning, "Pour it into me?", saved). Above the bubble the feeling
   picker lays the drops out in rows, with the quick mixer and the search bead on top.
   The layers unfold from wide to precise: the ten families (kids: the core feelings in
   kid words), then a family's top feelings, then a feeling's finer children; the
   tapped drop is marked in the middle of the first row and the drops beside it stay as
   faint corrections (neighbours, similar feelings) for a near miss. A layer larger than
   the picker pages with a "more" bead. Back goes one layer up. Dragging the marked drop
   up or down sets its strength (1-5, its size). Misty shows "+" while a feeling is
   marked; a tap pours it into him and the families start over, so one entry holds
   several feelings in the order they were poured. The quick mixer shows them as
   overlapping drops sized by strength, their colours mixed and a known blend named; a
   tap on one takes it out. Below Misty the record type row (feelings now, more in
   `home-and-records.md`) and one row of back / cancel / confirm. Confirm saves the
   entry, cancel drops it. Why: people who know the word log in 2-3 taps, people who
   do not narrow it down by seeing the shades, in the same gesture; Misty talking at
   eye level makes logging a conversation; whom, where, body and a note join, and the
   lupa finds a feeling by questions or filter.
4. **Journal** - entries (one or more feelings with intensity, optional event tag, note,
   share level), pinned key events, timeline, edit and undo. Edit reaches everything
   an entry holds, the time included (never in the future), because people log late
   and fix details afterwards; a pinned entry shows its pin in the timeline.
   Misty says a marked feeling's short meaning in his bubble, so a
   person confirms a word they understand.
5. **My city** - "the city is me": long-term districts (zones of experience) computed
   from recent entries; moves between districts are events; stats over long time.
   Each logged day lights a window on the map in the district that led it; a district
   tells me my own time there (days, last visit, feelings and areas that led there).
   Patterns open with up to three plain sentences the rules notice (area, body, what
   helped, time of day), each with "n of m" behind it and only with enough entries.
   Why: people find correlation charts unclear and want to know what goes with a mood;
   a sentence of noticing is readable, never a cause or a diagnosis.
   Adults get the metaphor explained once; kids get it as the main story.
6. **What now** - for each feeling, blend and district: what it tells you, why a small
   move toward stability is worth it (no toxic positivity: many unpleasant states are
   useful), 2-3 concrete steps by goal (calm the body, understand, express / set a
   boundary, redirect), and for a positive state what to anchor. Also "what can I do"
   when the feeling belongs to someone close.
7. **Sandbox** - the composer in a mode that never saves: pour feelings, confirm shows what they mean, the blend of two and what now, "Empty" starts over; nothing reaches the journal, stats, collection or rewards.
8. **Kids** - 6-8 core feelings, simple words, body and situation anchors, a friendly
   drop asking simple questions ("more like a storm or a fog?"); a parent can quickly
   log a child's feeling in the child's profile. Everything a child reads with the gentle wording and the simple vocabulary is
   in a child's words (pool names, answers such as "a bit of both", the body and need
   line), because adult family names are unreadable for a child. An adult's home shows
   the children's drops, so logging for a child is two taps (parents of several
   children asked for this). Children are added from the profile chooser, so the parent's own
   journal never becomes the child's.
9. **Profiles and guest** - several profiles on one device (me, children, a partner);
   a lockable guest mode so anyone can try the app without reaching my profile.
10. **Partner and family** - per-entry and default share levels (private / district
    only / feeling + intensity / full + "let's talk about this"), "what helps me now"
    (needs shift with the situation), private partner, intimate and cycle records sealed with the
    profile PIN and never shown in shared or child views. Locally exchanged through encrypted QR codes or files.
11. **Study** (the help) - one markdown help center explaining the system of emotions, why things
    are tracked, and the metaphor; every text, advice and help lives in one JSON file
    per language.
12. **Smart suggestions** - support scenarios picked from the state and history by a
    rule engine, optionally by a small AI model running only on the device
    (`ai-support.md`).
13. **Settings** - language, mode (adult / kid), motion level, sound
    (optional tones per feeling via Web Audio, off by default), data export/import,
    a liquid-feeling toggle style throughout.
14. **Body map** - a small figure (front and back; the kids drop-character style with
    the simple vocabulary) on which one tap marks where a feeling sits in the body and a second
    tap picks how it feels there (tight, heavy, warm, cold, trembling, butterflies,
    ache, energy). Attached to an entry or logged alone, no typing; the journal and
    stats show where feelings live in the body over time: one readable figure, all
    feelings or one family, the hottest places named with their usual sensation.

## Product principles

- Mobile first and **superb on a phone**, good on desktop. One-handed reach.
- Liquid is the interface: every meaningful action has a liquid response.
- Runs on weak devices: performance tiers, a no-WebGL and reduced-motion fallback that
  is still pleasant.
- All local and free. Nothing leaves the device unless the person exports or shares.
- Optional server (separate private repo `atiris/feeltuner-server`). First a minimal
  opt-in relay: it only carries end-to-end encrypted snapshots, talk requests and
  help calls between paired devices and sends push notifications about them, so a
  partner learns of a talk topic without scanning a code. Later, paid: encrypted
  storage and sync between own devices. The client has a backend seam, never a
  dependency; local QR / file exchange keeps working without any server.
- Complete English and Slovak from day one, opened in the browser's language.
- Owner first; public use welcome. Feedback channel after release: GitHub issues only.
  No participant research. Fictional data only in tests and examples.
- Claims stay modest: naming a feeling, a chart or advice is not therapy or diagnosis.
- Feels like a game, not a form: a simple surface with depth on demand (the first
  screen asks one thing; blends, body map, areas, sharing appear when reached for),
  readable at a glance, visually striking, so people want to play with the liquid.
- Coming back is rewarded, never punished: a day with a log adds something visible
  and lasting; no streak that breaks, no lost progress, no guilt texts, no nagging
  notifications. The set, chosen to fit together (one reward per logged day, one
  per first-found blend):
  - **Dew drop**: each logged day leaves one drop in the collection, tinted by that
    day's feelings and shaped by its date, so no two are alike; a shelf to play with.
    Why: the liquid itself is the reward, and the shelf shows a life, not a score.
  - **City light**: the same day lights a window in the district that led that day.
    Why: the city grows with use, and the light sits where the feeling lived.
  - **Discovered blend**: the first time a blend is reached it becomes a card.
    Why: blends are the depth of the model; finding them is curiosity, not duty.
  - **Kids' sticker**: in kids mode the day's drop is a face sticker in the jar,
    its expression from the day's leading family. Why: the same reward, read by a child.
  Rewards are derived from the entries every time (never stored), so an import, an
  edit or a deleted entry keeps the collection right, and a gap is simply no drop.
  Left out: a weekly story (a replay is a feature of its own, not a daily reward).
- **Gentle reminder**, off by default: each profile may choose one local notification
  a day at its own time, only on a day without a log, with an inviting text and no
  name on it (a shared device shows it to anyone). Why: some people want a nudge to
  come back, but the app never counts what was missed. A web app can only show it
  while open in the background, or when an installed app is woken by the browser;
  a reminder pushed by the relay is left out: the server would keep a daily schedule
  per device, and iOS shows every push, so "only on a day without a log" could not hold.
- **A way home from every view**: the drop is the main navigation, and every other view
  carries a small home link at the top, because an installed iOS app has no back
  gesture and home holds the children's drops, talk requests and help calls. After a
  move, focus lands on the view's title and the page title names the view.
- **Installable, and said so**: settings offer the browser's install prompt or short
  steps where there is none, and help explains that the app works offline and that
  installing keeps the journal safer and lets the reminder come while closed; no banner.
- **Desktop keys**: N, J, M open a new entry, the journal and the profile page; the menu shows
  the letters on a fine pointer.
