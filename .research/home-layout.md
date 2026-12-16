# Home layout proposal (2026-12-16)

Input: `.specify/home-and-records.md`, `product.md` 1. and 3., `liquid-interaction.md`,
screenshots of home at 390x844 and 1440x900. One recommended arrangement, not a survey.

## 1. What is wrong now (by priority)

1. **Home and the composer use the same pixels.** The composer puts the mixer and picker
   rows at y 0-350 and the type/control rows at y 565-675; home has its title, prompt and
   quick-log tiles in exactly the first band and the city pool in the second. Fading home
   to a ghost leaves text and rims under the picker: "one on top of another".
2. **The fastest action is the farthest.** Quick-log tiles sit at y 182-266, out of
   one-thumb reach (`liquid-interaction.md` Mobile first), 450 px from Misty they belong to.
3. **The wrong thing looks like the button.** The city pool (about 240 px, crisp rim and
   highlight) outweighs Misty (110 px); "tap the drop" at y 113 reads as "tap the pool".
4. **The city, the stated subject of home, gets the leftovers.** Title + tagline + prompt
   + heading + tiles take y 16-266; the district name and line are squeezed under them.
5. **Dead weight on top.** Title and tagline (64 px) do nothing after the first day; the
   heading "Tvoje obvykle" labels something self-evident.
6. **Desktop has two axes.** Text and tiles hang on a left column (x 315), city and
   Misty are centred; the lopsidedness the redesign set out to remove. (Misty drawn 50 px
   right of the bead row in one screenshot was a resize-mid-spring artefact; a fresh
   load at 1440x900 centres him.)
7. **The bead row is 2 + 1**, a mild echo of the same lopsidedness (see question Q2).

## 2. Recommended arrangement, 390x844 (top to bottom)

Rule: reading at the top, doing at the bottom; one centre axis; Misty is the only large
crisp glass object.

| zone | y (px) | height | content | why |
|---|---|---|---|---|
| Top bar | 8-52 | 44 | left: profile chip (drop + name, opens the switcher; a dim 16 px "FeelTuner" wordmark when there is one profile); right: menu drop (338,8) | brand and "who am I" in one line, 64 px returned to the city |
| People strip | 60-104 | 44, 0 when empty | children's drops, talk requests, help calls as one horizontally scrolling chip row; a help call first | spec: "stay on home, above the city"; one row instead of two wrapping ones |
| City | 112-568 | 456 | district name (large) and its one line at y 124-190, then the pool with lit windows centred near y 380, at most 220 px wide, soft edge, no specular rim; the whole zone is one link to `#/journal/city` | the city becomes the hero; a softer pool is scenery, not a rival button |
| Quick-log shelf | 580-664 | 84 | the 5 usual tiles (67x84), no visible heading (kept for screen readers); the after-log follow-up grows upward over the city | primary action in the thumb zone, reads as drops budding from Misty; a shorter drag for the Misty hint |
| Prompt slot | 672-704 | 32 | "How do you feel? Tap me." as Misty's one-line bubble; shown only while the profile has no history | the instruction sits on the thing it names, then disappears |
| Dock row | 723-833 | 110 | Misty centred; beads at centre y 778: search x 12-56, filter 76-120, help 270-314 (unchanged, per spec) | already right |

With an empty people strip the city starts at y 60. At 360x740 only the city zone
shrinks (to about 350 px, pool 180 px); everything from the shelf down keeps its size.

**1440x900.** The same stack in one centred column, 720 px wide (the composer's width),
axis x 720. Top bar spans the window (profile chip at 24 px left, menu drop right).
People strip centred. City zone y 72-620, pool up to 320 px, name and line centred above
it. Tiles centred at y 640-724 with a 96 px pitch. Dock row y 770-880, Misty exactly on
the axis. The side thirds stay empty backdrop; nothing is left-aligned.

## 3. Handover when the composer opens

Rule: a home element is either fully there or gone; nothing with text or a rim stays at
partial opacity.

- **Hides completely** (150 ms fade, then `visibility: hidden` and `inert`): top bar
  left side, people strip, district name and line, lit windows, prompt bubble, the home
  beads (search lives in the composer on top of the picker), the menu drop (cancel is the
  way out; the mixer and search bead need that corner).
- **Quick-log tiles** drain into Misty as he rises (the same "drained back into Misty"
  motion the picker layers use), opacity only with reduced motion; on close they bud
  back out after he lands.
- **Stays:** the backdrop with its tilt sheen and the district pool as veiled colour
  only (no label, no windows), so the mood colour carries over and the composer's drops
  have a calm ground.
- The search and filter beads and a quick-log follow-up use the same handover.
- Closing reverses it in the order Misty lands, tiles bud, texts fade in.

## 4. Questions for the owner (where this departs from the spec)

- **Q1 Title.** The large "FeelTuner" + tagline leave home (wordmark only for a single
  profile; tagline moves to the first run and About). The spec does not require them,
  but it is a brand decision.
- **Q2 Beads.** Kept 2 + 1 as specified. Search and filter open the same panel; one
  "find" bead left and help right would be symmetric. This contradicts "three 44 px glass
  beads ... two left of him". Recommended: merge.
- **Q3 "The city fades".** Read here as: the label and windows disappear, only veiled
  colour remains. Stricter than `home-and-records.md` wording.
- **Q4 Menu drop** is hidden while the composer is open; the spec places it top right
  without saying when.
- **Q5 A bubble on home.** The spec gives Misty's speech to the talk position; a
  one-line prompt bubble at rest, for new profiles only, is new.
- **Q6 The pool's look.** `product.md` says "a pool of its family colour"; the proposal
  keeps the pool but softens its rim and caps it at 2x Misty. It touches the liquid bar,
  so the owner should judge it on a device before it is accepted.
- **Q7 Quick-log tiles** are not placed by any spec; the shelf above Misty should be
  written into `home-and-records.md` Home if accepted.
