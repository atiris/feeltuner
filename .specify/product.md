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

1. **The Drop** - a small, round, refractive water droplet (like real rain on glass,
   no gravity sag), lightly tinted by the current mood, docked bottom-right (bottom-left
   for left-handed). Tap opens the menu; dragging it to the other side switches
   handedness at once. Reacts softly to the cursor on desktop. Kids mode: the same drop
   with eyes and a smile.
2. **Tune** - progressive questions (yes / no / maybe / don't know) refine a vague
   feeling to a concrete one. Each answer pours, splits and blends colored liquid pools
   of the emotion families on screen, so the narrowing is *seen*. When a person cannot
   tell shades apart they get short explaining texts and contrasting examples.
   Two drops can be merged into a mixed feeling (a "crossroad") with its own meaning.
   Intensity is the size of the drop. Saving makes the liquid spill into the journal.
3. **Quick log** - an adult who knows what they feel logs it in 2-3 taps (recent and
   frequent feelings first), done within ~10 s.
4. **Journal** - entries (one or more feelings with intensity, optional event tag, note,
   share level), pinned key events, timeline, edit and undo.
5. **My city** - "the city is me": long-term districts (zones of experience) computed
   from recent entries; moves between districts are events; stats over long time.
   Adults get the metaphor explained once; kids get it as the main story.
6. **What now** - for each feeling, blend and district: what it tells you, why a small
   move toward stability is worth it (no toxic positivity: many unpleasant states are
   useful), 2-3 concrete steps by goal (calm the body, understand, express / set a
   boundary, redirect), and for a positive state what to anchor. Also "what can I do"
   when the feeling belongs to someone close.
7. **Sandbox** - free mixing of feelings to explore what blends mean.
8. **Kids** - 6-8 core feelings, simple words, body and situation anchors, a friendly
   drop asking simple questions ("more like a storm or a fog?"); a parent can quickly
   log a child's feeling in the child's profile.
9. **Profiles and guest** - several profiles on one device (me, children, a partner);
   a lockable guest mode so anyone can try the app without reaching my profile.
10. **Partner and family** - per-entry and default share levels (private / district
    only / feeling + intensity / full + "let's talk about this"), "what helps me now"
    (love-language style needs), a separate PIN-locked intimate diary never shown in
    shared or child views. Locally exchanged through encrypted QR codes or files.
11. **Help** - one markdown help center explaining the system of emotions, why things
    are tracked, and the metaphor; every text, advice and help lives in one JSON file
    per language.
12. **Smart suggestions** - support scenarios picked from the state and history by a
    rule engine, optionally by a small AI model running only on the device
    (`ai-support.md`).
13. **Settings** - language, handedness, mode (adult / kid), motion level, sound
    (optional tones per feeling via Web Audio, off by default), data export/import,
    a liquid-feeling toggle style throughout.

## Product principles

- Mobile first and **superb on a phone**, good on desktop. One-handed reach.
- Liquid is the interface: every meaningful action has a liquid response.
- Runs on weak devices: performance tiers, a no-WebGL and reduced-motion fallback that
  is still pleasant.
- All local and free. Nothing leaves the device unless the person exports or shares.
- Optional paid server later (separate private repo `atiris/feeltuner-server`):
  encrypted storage, sync between own devices and with partner/family, notifications
  (state changes, call for help or talk). The client has a backend seam, never a
  dependency.
- Complete English and Slovak from day one, opened in the browser's language.
- Owner first; public use welcome. Feedback channel after release: GitHub issues only.
  No participant research. Fictional data only in tests and examples.
- Claims stay modest: naming a feeling, a chart or advice is not therapy or diagnosis.
