# Design rules

The component manual (owner, 2026-12-16 and 2026-12-17). WHAT and WHY of one design
system: the app felt fragmented, pages did not match, the home had four round-button
looks, a range was balls growing from small to large and the day rating yet another
control. An audit found 7+ button recipes, 6+ card recipes, five radii, eight border and
eight fill alphas, three input styles, three header patterns and three "selected" looks.
Every screen now draws from the components below; a new kind of control, or a new look
of one, is added here first. Tokens live in `src/app/theme.css`; the live catalogue
`#/design` renders every component in its states from the real code.

## Principles

- **One look per job.** A round control is the glass bead, a value on a range is the
  value track, a choice from many is the choice panel. Why: a thing that looks the same
  is learned once, on every page.
- **Colour means a feeling, never a control.** Controls are colourless glass; only
  feeling drops (and charts of feelings) carry concept colours. Why: the liquid is the
  person's feelings, the chrome must not compete with it.
- **One glass for every button** (owner, 2026-12-18): "všetky tlačidlá prerobí na
  'sklenené' také ako mám na paneli tlačidiel dole - totožné okraje, totožný hover
  efekt, totožné správanie (tiež tlačidlo späť je asi dobrý príklad)". The reference
  is the glass bead of Misty's row and the header's back bead; every bead, pill, chip,
  segment and key has the same rim, the same hover and the same press (States, Glass
  bead, Buttons). Only shape and size differ. A spec that wants another look for a
  button is changed to this one. Why: the app had many button looks; one is learned
  once.
- **"Selected" has exactly one look**: the theme's solid glass (`--solid-fill` with
  `--solid-ink`: white 0.92 with dark ink in the dark theme, dark ink with light text in
  the light theme). Why: three selected looks made people guess what was on; white on a
  light liquid would not read as "on".
- **Four themes, one system** (`themes.md`): light (default) and dark, each in standard
  and high contrast. Every colour on this page is a role token in `theme.css` with a
  value per theme; a literal white or ink alpha in a component is a bug. Numbers written
  below as "white 0.09" or "ink" describe the dark standard values of that role.
- **Nothing moves the layout.** Hover, press, pick and clear change light and fill,
  never size or position; a value appearing never pushes its neighbours. Why: a control
  that shifts under the finger makes the next tap miss.
- **Only the liquid moves.** Controls fade or spring for 200-300 ms; drops and Misty
  have physics (`liquid-interaction.md`).
- **Thumb first.** Touch targets 48 px (44 the absolute minimum), primary actions in the
  lower half on a phone. Mobile first at 390x844, then 1440x900 (`AGENTS.md`).

## States

Every interactive component has these six states, with the same recipe everywhere:

| State | Clear glass (bead, secondary, chip, track) | Solid glass (primary, selected) |
|---|---|---|
| Rest | the bead's glass: `--glass-fill` (a bead keeps its approved clear `--bead-fill`), `--glass-line`, top-left highlight, inset top light, shadow 0 3px 8px / 0.28, blur 10 | `--solid-fill`, no border, `--solid-ink` text, the same highlight and shadow |
| Hover (fine pointer only) | `--glass-fill-hover`, `--glass-line-hover`, shadow lifts (`--lift-hover`) | `--solid-fill-hover` |
| Pressed (while held) | `--glass-fill-press` | `--solid-fill-press` |
| Selected | becomes solid glass | - |
| Disabled | opacity 0.6, no hover, no press | opacity 0.6 |
| Focus (keyboard) | 2 px outline `--focus`, offset 2 | the same |

Hover never moves or resizes anything; every button (bead, pill, chip, segment, key)
and the feeling drops add the soap-bubble rim (`liquid-interaction.md`). Pressed adds
the bead's short liquid wobble on every button (owner, 2026-12-18: "totožné
správanie"), none with reduced motion; it is a transform of the control's own paint
only, so the layout never shifts. Focus is the one place a feeling hue (calm)
appears on a control (`--focus`, its lightness per theme): the ring must be seen on the
glass and on the liquid alike, 3:1 in every theme.
Why one table: the audit found eight fill and eight border alphas for the same meaning.

Messages (ds-19): a status, a "sent", a failure or an error line is 13 px text in
`--text` or `--text-dim` with `role="status"` or `role="alert"`; its words say what
happened. Never a feeling hue for it: not red for a failure, not calm for "saved", not
a red or warm tint on an alarm or a remove button (that is a secondary pill with a
clear verb). Why: ds-19 found red errors, calm statuses and a threat-tinted "call for
help" in six files; colour means a feeling, and a red error reads as "anger".

## Tokens

- Colour roles, one value per theme (`themes.md`; the attribute `data-theme` and
  `data-contrast` on `<html>` pick the set): `--bg` (first paint), `--text`,
  `--text-dim`, `--glass-fill`, `--glass-line`, their `-hover` and `-press`, `--solid-fill`,
  `--solid-ink` and their `-hover`/`-press`, `--sheet-fill`, `--sheet-line`, `--card-fill`,
  `--card-line`, `--hairline`, `--icon`, `--focus`, `--track`, `--family-l`, `--family-c`,
  `--lift-hover`, `--panel-fill` (a dense surface that covers what is under it: drawer,
  popover, the composer's panels), `--scrim` (behind a modal). The feeling hues (`--hue-*`)
  are the same in every theme, and so are the physical ones: `--glint` and `--shade` (RGB
  triples of the highlight and shadow on glass and drops, used as `rgb(var(--glint) / a)`),
  `--drop-ink` (ink drawn on a feeling's colour: faces, labels on a drop) and the approved
  bead's clear `--bead-fill`/`-hover`. Artwork keeps its own paint: the body figures, the
  logo, the QR code (black on white to scan), the city lamps and Misty's heart.
- Radii: 50% (bead, drop, thumb), 999 px (pill), `--r-card` 20, `--r-sheet` 24 - nothing
  else, always from the tokens. A radius in rem follows the fluid root (1.2rem is 19.4
  on a phone, 21 on desktop), so it never matches the set (ds-16 audit: rows, shelves
  and profile cards drifted to 13-21). Sizes: `--bead` 48, `--tap` 48, chip 40, value
  thumb 28.
- Page column (`--page-w`, 48rem, about 845 px on desktop): every page's header row
  and content share this one centred column, so the back bead and the first line of
  text sit on the same left edge on every route. A page never sets its own narrower
  column (ds-16 found 672-845 px and a design page starting 86 px right of its
  header); a block of reading text may keep a shorter line inside it, left-aligned to
  the column. Wide pages (the city map, the body figure) let only the picture span the
  screen; their header, tabs and text stay on the column. Home centres its question
  and drops as one composition and is the one page without a left text edge: the
  person row, the drops and the desired line form one stack centred in both axes of
  the free area between the header and Misty's row (ds-17: at 390 the stack ended at
  y 412 of 844 and the thumb half stayed empty).
- Space: `--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24.
- Type: Inter Variable; the page header line in Bricolage Grotesque. Sizes 26 home
  question, 24 page title (`--fs-title`), 16 row title, 15 body, 13 meta, 12 label (the
  minimum). No px font size outside the tokens. Section labels 13 px caps.
  A question read aloud across a table (the talk game, ds-21) is Inter 24
  (`--fs-title`) weight 500: it is read at arm's length by two or more people; a 16 px
  row title is too small there, the display font is kept for the header line.
  Running text is 15 (`--fs-body`), set once on the body, so text without its own size
  inherits 15 - the fluid root size (`--fs-1`) is only the rem base for spacing, never a
  text size. Hint, meta, note and field-label text is 13 (`--fs-meta`), one shared
  style, not a size per page. Controls take `font: inherit`. Why: the audit found
  inherited text at 16.1-16.3 px, larger than the body and than the meta it meant,
  and drop names, hints and tags at 12.1-14.5. `--fs-0` (1rem, 16.1 on a phone and
  17.6 on desktop) is no text size either: it is where those 16.1 px notes, labels,
  legends and table cells came from (ds-18 found it in some 40 files); each use
  becomes meta 13 or body 15, and the token goes once the last use is gone.
- Contrast (owner, 2026-12-18: "vidím aj na veľa miestach nečitateľné písmo - buď je
  treba zmeniť background, alebo písmo"): every text, placeholder and icon meets the
  target of its theme (`themes.md`: AA in standard, 7:1 in high) against what is really
  behind it - the WebGL backdrop at its worst, through the glass. The background and
  the text tokens are set for that first; a surface that still fails gets a denser
  glass under its text, never a feeling hue.
- Motion: `--dur-fast` 200 (hover, press, fades), `--dur-base` 300 (open, close),
  `--dur-pour` 450 (liquid pours), `--dur-slow` 700; `--ease-out`, `--ease-spring`.
  Reduced motion drops pours and springs to an instant change, keeps fades.
- To add when the next plans touch them (ds-06 ... ds-09): `--r-pill` 999px, `--chip-h`
  40px (literals today).
- Scroll indicator (owner, 2026-12-18: "nepáči sa mi že sa scrollbar stráca za
  rozmazaným headrom a footerom .. ale asi ani v popredí by sa mi veľmi nepáčil.. dá sa
  dať prípadne len dovnútra, alebo nejako vymyslieť ináč"): the page's own scrollbar is
  hidden; one thin glass thumb lives only in the band between the header's lower edge and
  the top of the footer band, inset from the right edge, in theme tokens. It shows while
  the page moves or on hover and fades out, a mouse can drag it, wheel, keys and touch
  scroll as before; with reduced motion it appears and hides without a fade. A sheet or
  panel with its own scroll gets the same thumb inside its own bounds. Content still fades
  behind the header and footer (#35). Why: a bar that runs under the blur looks broken,
  one over the blur would cover the frame; inside the band it measures only what can be
  read.
  Chosen (ow-02b): "len dovnútra" - the track is the band between the header's lower edge
  and the footer band's top, at the screen's right edge on every width, 5 px glass
  (`--glass-fill-hover`, `--glass-line`). Rejected: a full-height thumb in the foreground
  over the blur, which the owner only half accepted ("v popredí ... neviem"). Also rejected:
  the page column's right edge plus 12 px on desktop, because a thumb there would sit next
  to the content, and a mouse looks for it at the screen's edge.

## UI icons

- Add one named path to `src/app/icons.ts`. Reuse it for the same action everywhere,
  including help and onboarding. Map domain IDs to these paths in their respective modules.
- Use a 24 × 24 viewBox with one path. Centre the drawing at (12, 12), usually within
  4–20. Keep the centreline within 2–22 and leave at least 3 units between parallel lines.
  Use one clear silhouette and only the details needed to distinguish it at 22 px.
  Reserve expressive faces for feelings and Misty.
- The 24 × 24 viewBox is reserved for UI icons. The shared rule in `theme.css` provides
  currentColor, no fill, round joins and ends, and a non-scaling 1.5 px stroke.
  Size the SVG in the component. Keep the hit area independent of the drawing.
- Label the control and hide its decorative SVG from assistive technology. Give
  standalone status icons an accessible name. The home mark uses a single dark wave
  over the profile picker's swatch. Its glass stays clear and the hue identifies the profile.
- Review the automatic grid in `#/design` beside the glass bead examples at 390 × 844
  and 1440 × 900. Check light and dark themes and the smallest actual use. Run
  `npm run e2e -- design.spec.ts` to check geometry and computed stroke styles.

## Components

Each entry: anatomy, states beyond the table, sizes and tokens, when to use it, why.

Binding (owner, 2026-12-19): every page that uses a kind of component follows its entry
here and its look in `#/design` (https://feeltuner.com/#/design); a page never keeps an
own variant. A deviation is fixed on the page, or the entry changes first and every user
of the component follows. Why: the manual only helps when no page is an exception.

### Glass bead

- Anatomy: a 48 px circle of clear glass (fill 0.09, border 0.34, a top-left highlight,
  inset top light, soft drop shadow, blur 10), a 22 px stroke icon (stroke 1.5 px, round
  caps); the menu's three lines are 24 px wide. Always an `aria-label`.
- Selected or open: solid white 0.92 with an ink icon (the menu while the drawer is
  open, a toggled filter).
- When: every round icon-only action - menu, search, filter, help, record types, back,
  cancel, confirm, panel close, the sub-page back, the choice panel's confirm ring.
  No other round button exists.
- Help mark: the one "?" is the full bead in the page header, left of the menu bead
  (`home-and-records.md`, Page frame); no small "?" sits next to a heading or a tab row.
- Small bead: 32 px inside a 44 px hit area, for an action inside a row (the search
  pill's clear bead, a body row's remove): a full 48 bead would outweigh the row.
- Reference (owner, 2026-12-18): the beads of Misty's row and the header's back bead
  are the look every other button copies (Buttons); a change to this recipe is a
  change to all of them, made once in the shared code.
- Why: one round thing that always means "an action" is learned once; the audit found
  eleven own round buttons (`## Inventory`).

### Drop grid (owner, 2026-12-19)

- Every grid of drops - the feelings on home, the finder's results, Misty's options,
  the games, the study's topics and every later list of drops - uses one layout: the
  same drop size as the home feelings, never shrunk to fit; 3 per row on a narrow
  screen (up to 480 px wide), 4 per row wider; rows laid out from the top of the free
  area. When a sheet or panel opens below (finder, games), the grid moves up while
  there is vertical room, instead of getting smaller; with no more room it shows as
  many rows as leave the choices below fully visible and scrolls the rest. Why: the
  home showed 4 x 2, the finder over the same area 3 x 4, the games smaller drops -
  one layout is learned once.
- Long press on a feeling drop (about 500 ms, without moving) opens its concept card:
  the name, the family, a short explanation and an example (`ConceptCard`), as a
  sheet; a tap still chooses. `#/design` shows the card.

### Option drop (owner, 2026-12-19)

- The choices that are not feelings (Misty's options, the games, the study's topics,
  later lists) are drops of the feeling drop's look in a light palette, the icon in
  them in opaque `--drop-ink` in both themes, the label under the drop
  like a feeling's. The light colours never mean a feeling.
- Light palette, by position, used the same everywhere (the first option of any list
  is always rose, the second peach, ...), OKLCH, tokens `--opt-1` ... `--opt-10`:
  1 rose (0.90 0.05 15), 2 peach (0.91 0.05 55), 3 butter (0.93 0.06 95),
  4 mint (0.92 0.05 150), 5 aqua (0.92 0.04 195), 6 sky (0.90 0.05 235),
  7 lavender (0.89 0.05 285), 8 lilac (0.90 0.05 330), 9 silver (0.90 0.005 0),
  10 sand (0.91 0.03 75); an 11th option starts again at 1. A list keeps its order,
  so an option keeps its colour.
- Alive (owner, 2026-12-19): like every drop they wobble gently and irregularly, each with its own outline, phase and period; still with reduced motion. The glass beads of the footer row follow later (backlog).
- Irregular drift is the default life of every round button on the app's surface that is
  not a feeling (owner, 2026-12-19): help's study room topics, the games, the record kinds
  of Misty's menu and the profile cards' drops flow at random moments into a random new
  outline with a slight squash, never in step; feelings keep their own family motions.
- Why: the options read as part of the same liquid world as the feelings, while the
  pale colours keep them apart from the feeling hues.

### Study (help)

- The help is called "Študovňa" / "Study" (owner, 2026-12-19) in the header, the
  bead's label and the menu. Its page: the topic search pill on top, then the main
  content ("Ako používať FeelTuner" / "How to use FeelTuner") as the first option drop,
  then the other topics as option drops (Drop grid). Opening a topic shows the reading
  page (Page header, Reading page).

### Feeling drop

- Anatomy: a glossy circle in the concept's colour (OKLCH, family hue, `--family-l`
  0.74, `--family-c` 0.14), highlight and rim; a mixed drop shows up to three colours
  swirled; the kids' face drop adds eyes and mouth. Label 12-14 px under it.
- States: rest breathes (family animation, ds-09); hover = soap-bubble rim only;
  picked = a white ring 2 px around it, never a size change; disabled does not exist
  (a feeling that cannot be picked is not shown).
- Sizes: 76 px (68 px under 380 px) for every drop in a drop grid: home's feelings and
  drill-down levels, the finder's results; 56 px for the other drops picked by a tap
  (the marked drop and composer choices in a panel); 48 px in narrow
  columns (the body panel's feelings, the group above the body figure); 40 px only
  where a feeling is shown, not picked (lists, journal, catalogue).
- Tap target (owner, 2026-12-18: "tlačidlá / krúžky emócií ktoré sa klikajú by mali
  byť dostatočne veľké"): a pickable drop's hit area is the drop with its label, never
  under 48 x 48 px, with at least 8 px between neighbouring hit areas; at 390 px a
  picker row holds four 56 px drops. Labels 13-14 px, up to two lines, never cut.
- When: wherever a feeling itself is shown or picked. Never as a control icon, nor as
  a decorative mark on a menu row or a section.
- Composer exception (ds-17): the marked drop in the composer grows with its poured
  strength from 56 up to 72 px. There the size is the amount poured by dragging, the
  one size that means something; every other picked drop keeps the ring-only rule.
- Why: colour means a feeling; a drop that grows when picked (1.12 today) shifts its
  neighbours and implies "more feeling".

### Buttons

- Every button is the glass bead's glass (owner, 2026-12-18, Principles): a pill is
  the bead stretched to its label - the same border, highlight, inset light, shadow,
  blur, hover, soap-bubble rim and press wobble. Primary: that pill solid white 0.92,
  ink text 15 px weight 600, min height 48, padding 0 24. Secondary: the clear glass
  pill, the same size and type. Text link: only inside prose, underlined, inherits the
  colour. The one exception is the welcome's Back and Skip (Welcome wizard) (owner,
  2026-12-18): quiet ways out, dim text with a faint underline, so they never compete
  with Misty's question. An
  icon-only action is the round bead, never a pill.
- Fill (ow-07): a pill, chip, segment or key carries text and takes `--glass-fill`, the
  fill th-05 measured for text contrast; the bead keeps its approved clear `--bead-fill`
  (`themes.md`). Everything else of the recipe is the same code (`theme.css` `.glass`).
  Why: a clear 0.09 fill under 15 px text fails contrast on the bright liquid, and the
  owner approved the beads as they are.
- Rejected (owner, 2026-12-18): the reported fixes of hover only on beads and drops,
  a scale-only hover and a pill recipe of its own; they are replaced by the one glass.
- One primary per view at most (save, confirm); everything else is secondary. A
  destructive action is secondary with a clear verb; its confirmation sheet holds the
  primary.
- One-line label (ds-20): a button's label fits one line at 390 px in both locales,
  at most about four words; what needs more explaining goes into a 13 px hint under
  it. Why: ds-20 found settings pills wrapping to two and three lines ("Exportovať moje
  záznamy ako čistý JSON"), which reads as a text block, not a button.
- Why: two button looks map to "the one thing to do here" and "the rest"; underlined
  text buttons outside prose were missed as buttons.

### Chips and filter groups

- Chip: a glass pill 40 px tall, padding 0 16, 15 px text; selected = the solid look;
  multi-select chips use `aria-pressed`, single-select groups `role="radiogroup"`.
- Filter group (ds-09): the chips of one group stand on one continuous poured liquid
  band (the sheet's glass, a joined metaball outline behind them), so a group reads as
  a group; groups are separated by a 16 px gap. General choices sit at the bottom near
  the thumb, finer shades above them. The valence group carries the hint "if you feel
  several things, name one first, then the next".
- Person chip (ds-17): a chip naming a person (me, a child) may show that person's own
  20 px profile drop at its left - identity, not a control state; no other chip carries
  colour. Selected is still the solid look.
- When: picking one or a few from a short visible set (up to about twelve). More than
  that, or a set that needs searching: the choice panel.
- Why: a chip row shows every option at once; pouring a group together says which
  options exclude each other without a heading.

### Segmented tabs

- A pill track (glass recipe, padding 4) with equal segments 40 px tall; the selected
  segment is a solid white thumb with ink text. Two to four segments, labels one word.
- When: switching views of the same thing (journal list, city, stats ranges). Never
  underlined text tabs, never chip rows used as tabs.
- Record steps (ds-19): the steps of a record (people, partner) are this track too,
  above the step's choices; a label may be two short words when four segments still
  fit 358 px ("Chýba mi"). No "done" mark on a segment: the step's own choices show
  what is filled. "Next" under the step is a plain secondary pill. Why: the step chips
  wrapped to two rows at 390 and looked like the choice chips under them.
- Why: the thumb shows where you are and what else is there in one shape.

### Choice panel

- Anatomy: a sheet (on a phone docked at the bottom, on desktop a centred sheet at most
  520 px tall) with a search pill on top and the list below. Rows 48 px, 16 px label,
  optional 13 px hint, an optional drop or flag at the left. Preferred options first
  under a 13 px caps label, then all options in the locale's collation (the preferred
  ones again among them).
- Confirm modes: `tap` (a tap confirms and closes) and `ring` (a tap marks the row with
  the selected look and a confirm ring - a solid glass bead - appears at that row's right
  end; a tap on the ring confirms; a tap on another row moves the mark).
- Multi-choice with the confirm ring (owner, 2026-12-19): rows toggle their mark; no
  ring in the rows. Under the list a fixed footer row: "Vybrané: N" / "Selected: N" (13 px
  dim, left) and the confirm bead (the solid glass bead with a check, right), always
  visible, also with nothing marked (it then confirms an empty choice). Why: the ring on
  the last marked row vanished when that row was unmarked, leaving no way to confirm.
- Keyboard: arrows move, Enter confirms, Escape closes. With the on-screen keyboard
  open the panel follows `visualViewport`: the search pill and at least three rows stay
  visible above the keyboard.
- Trigger: a secondary pill showing the current value and a chevron.
- When: a choice from many (language, concept, group, area, place, person).
- Why: confirming is never far down the panel, the list never hides under the keyboard,
  and every long list behaves the same (ds-06 builds it).

### Value track: slider, scale and day rating

One family, one look for a value on a range (ds-07 builds it). Decided here (2026-12-17):

- Anatomy: a header line (the scale's name 15 px weight 600 at the left, the value at
  the right in a fixed slot of 13 px tabular numbers, "-" when unset), an optional
  13 px hint under the name, then the track row, 48 px tall (the hit area). Every
  scale's name says what it measures, or its hint does ("Teplo" becomes "Vrúcnosť").
- Numeric scales with a word per step (feeling strength, energy, sleep quality, desire, satisfaction, atmosphere; not the 0-9 day rating) put the
  whole reading in the header: "**Title** · word · 3/5" on one line, the title in the text
  colour and weight 600, the word and the fraction muted, wrapping after a dot. The
  slider's own value text carries the same words (owner, 2026-12-18).
- One header for every track (owner, 2026-12-19): "**Title** · value · step" - the
  value is the step's word or the formatted number with its unit ("Spánok · 7 hodín"),
  the step the fraction "3/5" only on scales with words per step. Unset: "**Title** ·
  Nevybrané" ("Not chosen"); a track may name its own unset word that agrees with its
  title - sleep: "Spánok · Nenastavený" ("Sleep · Not set"); never a fraction or "-". Under every
  track its two ends (12 px dim): the first and last step's word on word scales, the
  formatted min and max on sliders ("0 h", "12 h"), the given `ends` otherwise. This
  replaces the right-aligned value slot above. Why: one reading order everywhere, and
  the ends tell the range before the first touch.
- Track: a 6 px pill groove of white 0.16 without a border; from the start to the value
  it is filled with solid white 0.92, so the value reads as a level poured into the
  groove. The ends are inset by the thumb's radius plus the room of its halo and shadow,
  so neither ever leaves the track and no parent's edge can cut them.
- Thumb: a 28 px circle of solid white 0.92 with the bead's highlight and a soft shadow
  (0 3px 8px / 0.28). Pressed or dragged: a 6 px halo of white 0.25 (a shadow, no size
  change). Focus: the focus ring around the thumb.
- Slider (continuous or fine steps, e.g. sleep 0-12 h by 0.5): drag anywhere on the row
  or tap a point; the thumb follows.
- Scale (a few steps, e.g. 1-5 atmosphere, desire): 6 px step dots on the groove (white
  0.5; ink 0.35 where the fill covers them); a tap anywhere snaps to the nearest step;
  the end labels (12 px, dim) sit under the first and last step.
- Day rating (0-9): the scale with ten steps and a digit 12 px under every dot (the
  picked digit full white, weight 600); the thumb carries the picked digit in ink 13 px.
  One area at a time (`wellbeing.md`), each skippable.
- Ends (owner, 2026-12-18: "keď ťahám slider z úplne ľavej strany tak sa mi niekedy
  zasekne ... gulička je orezaná"): the thumb and its press halo are fully visible at
  the minimum and the maximum in every container (sheet, card, panel), and a drag that
  starts on the thumb or the groove at either end always moves it. The thumb's grip (the
  row's height, as wide) is never taken for a scroll; elsewhere the row lets a vertical
  swipe scroll. A press is a tap only while it travels less than a few pixels, so a drag
  that stays on the picked step never clears it.
- Unset: no fill and no thumb, only the groove and the dots. Clear: a second tap on the
  picked step or the thumb, or Delete; no "x" appears, nothing shifts.
- Width (ds-19): a track fills its column; it never shrinks to its name. Every record
  in the composer stands in one centred column at most 26rem wide (the day record's),
  so its scales are as long as each other and never span a 1440 screen. Why: ds-19
  found the four atmosphere scales of a people record 208-224 px long and centred,
  the intimate desire scale 113 px, and the partner record 1405 px wide at 1440.
- Accessible: `role="slider"`, `aria-valuetext` with the value and its meaning, arrows,
  Page Up/Down, Home/End.
- Rejected: balls from small to large (`DropScale`): size reads as "more feeling", the
  row shifts on pick and on the "x" that appears. A row of digit chips: ten 40 px chips
  do not fit 390 px, and they look unlike every other scale. A feeling-coloured thumb:
  colour means a feeling. A native range input: every browser draws its own.
- Why: one track learned once covers sleep, atmosphere, desire and the day; a filled
  groove shows the value at a glance without any size change.

### Text input and search pill

- Text input: a glass pill 48 px tall, padding 0 16, 15 px text, placeholder in
  `--text-dim`; the label above it 13 px dim. Text area: the same glass, radius 19
  (1.2rem, the only exception, for multi-line text), padding 12 16.
- Search pill: the text input, no search icon, with a clear bead
  (a 32 px glass bead inside a 48 px hit area) at the right once there is text.
- States: focus = the focus ring; disabled = opacity 0.6 (text must stay readable);
  invalid = a 13 px line under the field, never a red border.
- A text area shows no native resize grip; it grows with its text up to its sheet or
  card (ds-20: the grip is a browser look the manual lacks).
- Why: one field look; red is a feeling hue, not an error colour.

### Input with confirm

- Anatomy (owner, 2026-12-19, the preferred of two variants): the text input, then at
  its right, outside the field, an 8 px gap and the confirm bead - a 48 px glass bead
  with a check, solid (the primary look) once the value can be confirmed, disabled
  until then. Enter confirms too; the bead keeps the on-screen keyboard open
  (`ConfirmField`). The label above the field, 13 px dim. Several such fields in one form
  (name, then password) each carry their own bead only when each confirms by itself;
  one form that confirms all of them puts the bead on its last field.
- When: every single value typed and then confirmed (a name, a login, a password, an
  address); never a separate "Save" pill under one field.
- Rejected: the bead inside the field (it crowds the text at 390 px and hides the
  field's end).
- Why: one way to confirm a typed value, learned once.

### Toggle

- The liquid toggle: a 52 x 32 pill track and a 24 px knob that flows across as a
  drop. Off = clear glass track, white knob. On = solid white 0.92 track, ink knob (the
  selected look; the calm tint of today is replaced, design-fix-1). Disabled 0.4.
- When: an on/off setting that takes effect at once. A choice of options is chips or
  tabs; a confirmation is a button. Plain checkboxes are replaced by it (`## Inventory`).
- Settings row (ds-20): inside a fold or card, every setting is one row separated by
  hairlines. Use `ToggleRow` for profile switches. Keep the hint in the same text column
  as the name with a 4 px gap and at least 8 px before the next divider. The switch
  references the hint through `aria-describedby`. The shared row uses
  hairlines (white 0.12): the name 16 px weight 600 at the left, an optional 13 px dim
  hint under the name, the control (toggle, choice-panel trigger, a short pill) at the
  right on the name line, the row at least 56 px. A group of rows inside a fold gets a
  13 px caps label, never a sub-heading of its own size nor a card of its own.
  Rejected: the toggle on the name line with the hint full width below and a 13 px
  label beside a toggle (two of the three layouts ds-20 found); a nested card for a
  group ("Pripojiť cez server", "Moje úložisko").
- Why: one switch look; the liquid knob keeps the app's feel in settings.

### PIN pad

- Anatomy (ds-20): a sheet with the title row (title, the close bead = cancel); under
  it the slots, one 14 px ring of white 0.6 per digit, filled solid white 0.92 when
  typed; then a 3 x 4 grid of keys: clear glass circles 64 px with 24 px digits
  (weight 500, tabular), the last row empty | 0 | erase (a key with a 22 px stroke
  erase icon). A message (wrong PIN, wait) is one 13 px line `role="status"` under the
  slots; a wrong PIN shakes the slots once (not with reduced motion).
- The keys are the one round control larger than a bead: thumbs type ten digits in a
  row, and 64 px keys with 12 px gaps keep the grid within 216 px.
- Rejected: 48 px beads as keys (easy to miss while typing), calm-filled slots and a
  calm key tint (colour means a feeling), a text "Cancel" key (the close bead already
  cancels), the glyph `⌫` (an icon like every other action).
- Why: the pad was an own look (4.4 rem blobs, calm slots) on the most private screen.

### Card

- Radius 20, fill white 0.08, border white 0.18, shadow 0 6px 18px / 0.16, blur 10,
  padding 4 16 16; its title is an `h3` 16 px weight 600.
- When: a group of related content on a page (a settings fold, a help article teaser,
  a record summary). Never a card in a card; a list inside a card uses rows with
  hairline separators (white 0.12).
- Fold (ds-18): a card that opens and closes (the anchors shelf, the private records,
  a settings fold). Its summary is the card's title row, at least 48 px tall, 16 px
  weight 600, with a chevron at the right that turns in `--dur-fast`; never a chip as
  the toggle. Why: the anchors shelf, the private list and the settings folds were
  three looks of one "open this group".
- Record list (ds-18): a list of records grouped by day (the journal) is a 13 px caps
  date label above one card per day, its rows at least 56 px with hairlines. A row:
  a 52 px well at the left (the feeling drop for a feeling record; for any other
  kind the composer's record-type icon, 22 px stroke in a 40 px clear glass circle
  that is no control, so it has no hover), a 16 px weight 600 title naming what the
  record is, the 13 px meta line (time, areas, the values), and an optional glass
  bead for a row action at the right. Rejected: a glass card per record (a stack of
  cards with no group), a text badge ("Deň", "Telo") in the well (a look the manual
  lacks), a tinted row for a key event (colour means a feeling).
- Empty state (ds-19): a list with nothing in it yet shows one 13 px dim line where
  the list would stand; an illustration, if any, is clear glass (white), never a
  feeling hue. Rejected: a dashed box (a look the manual lacks), a card for "nothing".
- Row actions (ds-21): a list row carries at most one row-action glass bead at its
  right. A row with more actions (done, let go, remind later, remove with a confirm)
  opens a sheet of that row on tap: its title row names the row, the actions are
  secondary pills, a choice among times or options is a chip group, and a destructive
  action asks inside the sheet. Choice controls that set up the active item (the
  profile's hue and mode on My profile, `Me`) are a form, not row actions. Why: ds-21 found
  five 44 px pills under every parked thought (200-306 px per thought at 390) and
  `People` "pair again" rows with an inline confirm of two pills. Rejected: smaller
  pills in the row (under 48 px, breaks Thumb first), a "more" menu (a look the manual
  lacks).
- Why: six card recipes became one surface.

### Sheet

- A floating panel: radius 24 (on a phone the top corners only, docked to the bottom
  edge with the safe area), dark warm glass `--sheet-fill`, border white 0.22, blur 18;
  a scrim of black 0.45 behind it. Max height 88% of the visual viewport. From 900 px
  wide it is 36rem wide and centred, never the full screen width (ds-17 found the
  finder sheets 1419 px wide at 1440). A sheet docked above Misty's row (filter,
  search, home after-log) ends 8 px above the row and grows up to the header band
  before it scrolls. Opens and
  closes in `--dur-base` (slides up; opacity only with reduced motion). Closes with
  the scrim, Escape, a swipe down or its close bead.
- Title row (ds-18): the sheet's title (16 px weight 600) at the left and the close
  bead at the right of its first row; no "Close" text button at the end of a sheet
  (ds-18 found it last in four sheets, under the save, after 1100 px of scrolling).
  The sheet's labels and legends are the 13 px field label. A delete inside a sheet is
  a secondary pill with a clear verb, never tinted red (colour means a feeling).
- When: a task on top of a page that returns to it (choice panel, filter, a record's
  detail, a confirmation). Pages are routes, not sheets.
- Writing sheet (ds-19): long free writing (the personal diary) is this sheet at its
  max height, the title row first (its date as a 13 px meta line under the title, the
  close bead stores and closes), the text area filling the rest; the dictation mic is a
  glass bead whose listening state is the selected look. Rejected: a full-screen panel
  of its own (a second overlay recipe; the keyboard takes the lower half on a phone
  anyway).
- Drawer: the menu is the same recipe sliding in from the right (radius on its left
  corners), a glass-bead close, the profile line as a 16 px row title with a chip,
  13 px caps section labels and 48 px text rows without marks.
- Why: one overlay recipe; today `Sheet` itself uses another radius and fill.

### Page header

- Fixed at the top: a glass bead at the left (home: the logo wave, a link home;
  elsewhere: back) and one line `<context> - <place>` in the display font at 24 px
  weight 600, one line, scaled down on a narrow phone, an ellipsis as the last resort.
  Its band is clear frosted glass (blur 10, no tint) fading out at its lower edge.
  Nothing else sits in the header (`home-and-records.md`, Page frame). Its row sits on
  the page column on every route, wide pages included.
- Reading page (ds-20, ds-21): a page that is mostly text to read (a help topic, an
  article) carries its title in the header line ("Pomoc - Systém emócií", "Články -
  <title of the article>") and has no in-page title; its sub-headings are 16 px weight
  600, the text column at most 40rem, left on the page column. Why: ds-20 found the
  topic title twice (header "Pomoc", a 20.5 px heading without a token) and
  113-character lines at 1440; ds-21 the same in an article (header "Články", an
  in-page title, the text 845 px wide at 1440).
- Why: every page starts the same way, and the way back is always in the same place.

### Footer band and Misty's row

- Five slots in one row, symmetric around Misty (owner, 2026-12-19): search, journal |
  Misty | help, games. Help is an open book icon, never a question mark; journal a quill (the pen that wrote), never a book like the study.
  Every bead is a toggle: a tap turns it on (the pressed look,
  `aria-pressed="true"`) and shows what it opens (the finder, the journal, the study,
  the games) in the area above the row; a second tap turns it off and returns the view
  that was there before; turning another bead on turns the first off. Misty opens his
  options the same way. `#/design` shows the whole row in its rest and on states.
  Neighbours keep 14 px clear room on a 390 px phone, growing linearly to 1.8 times at
  900 px and wider; equal margins to both screen edges. Misty on home is 64 px, full
  size in the talk position (owner, 2026-12-19: 64 px, only a little larger than the 48 px beads).
- The footer band starts 44 px above Misty's top and the header keeps 20 px under its row (owner, 2026-12-19: the inner margins read too small against the outer ones): the page softens and fades out under
  it like under the header (clear frosted, no tint); Misty's body is cut out of it.
- Talk position (`#/new`, ds-17): the composer lays out from the bottom up - back,
  cancel and confirm sit where Misty's home row sits, the record types above them,
  Misty above those, the choices above him. The search bead keeps 16 px to the page
  column's right edge (on a phone the screen edge), like the header bead. Rejected:
  Misty at 58 % of the height (the actions sat mid-screen, 190 px empty below them).
- Why: every action sits where the thumb already rests, and the content never fights
  the row for contrast.
- Tips (owner, 2026-12-19): the row's beads, Misty and the finder's filter toggles show
  their name as a small glass pill right above them (`BeadTip`). A mouse rests about
  500 ms; then the tip moves from bead to bead at once while the row stays warm. A finger
  or pen holds still about 500 ms (the same long press as a feeling drop's card): the tip
  shows while the finger stays, lingers about 1 s after the lift and goes at once when
  the finger moves. The lift after a tip does nothing - no view, no menu, no toggled
  filter; Misty keeps his pressure in the liquid but his options stay closed. A shorter
  tap acts as always. No browser callout, context menu or text selection on the hold.
  Why: a phone has no hover, and an icon-only row must still say what it does.

### Toast

- A pill at the bottom centre above Misty's row, never covering it: the sheet's glass
  (`--sheet-fill`, border 0.22, blur 18), 15 px message, an optional secondary pill
  action (undo). Stays 5 s; `role="status"`.
- When: a short confirmation of something done, with undo where it can be undone.
  Misty's notices and reward moments are Misty speaking, not toasts. A save that
  opens a follow-up sheet (the home after-log) puts the confirmation and undo in that
  sheet's top line instead: two surfaces never stack (ds-17 found the toast over the
  after-log). Rejected: the toast above the sheet (no room at 390), a sheet shortened
  while the toast shows (it resizes after 5 s).
- One line: the toast takes the width its text needs, up to the screen width minus
  32 px.
- Why: one feedback look, out of the thumb's way.

### Colour mixer

- A sheet (owner, 2026-12-19) with the panel's close bead (X) top right like every
  sheet. Body: the mixing wheel (the paint drops on a ring, the result drop in the
  centre) and its tools "Od začiatku" / "Start over" and "Krok späť" / "Step back"
  (secondary pills). From about 560 px of sheet width two columns - the wheel left, the
  tools stacked right; narrower, the tools are one row of two pills under the wheel.
  Under them the text "Farbu si môžeš namiešať postupným klikaním na základné farby. Na
  potvrdenie klikni na výslednú farbu v strede, pre zrušenie môžeš kliknúť mimo
  panela." with the confirm bead (check, solid) at its right.
- Start over: the centre turns white and the drops are cleared; the next paint starts
  the mix alone (white is not mixed in). Step back removes the last added drop (before
  any drop: disabled). Confirm: the centre drop or the bead; cancel: outside the sheet,
  the X or Escape. A mix without a hue keeps the profile's hue.
- When: every place that picks a colour by mixing (the profile colour on My profile).
- Why: one mixer learned once; the confirm and the undo were easy to miss inside the
  wheel.

### Welcome wizard

The first run (owner, 2026-12-18; canvas https://claude.ai/artifact/72TJxYH4bzc4GS5PbVnWxR):
language, backup or new profile, name, vocabulary, on-device AI, local or account,
then the tour "Poďme na to" / "Getting started".

- Panel: one panel per step on the column at most 32rem, `--panel-fill`, `--sheet-line`,
  radius `--r-sheet`, padding 20 16, 64 px below the top. Its question is an `h1` 26 px in
  the display font; a 15 px dim explanation under it if needed; then the step's
  controls; its pill (Continue, Yes) last, at the right. No pill of the welcome is
  highlighted (owner, 2026-12-19): every one, also each of a pair (Registration, Local
  mode), is the secondary glass, never the solid primary. Two equal choices
  (vocabulary, backup or new) are chips stretched to cards (`WhoStep`), an 84 px drop on
  top and a short explanation under the label (owner, 2026-12-18: "obrázok vhodný hore
  (asi guličkového dizajnu) a pod tým vhodný text"); options a person
  turns on or off are settings rows with the liquid toggle (Toggle), never checkboxes.
  A picture only where it explains better than words; no decorative shapes or diagrams
  (owner, 2026-12-18: "nechcem obrázky ak to nepomôže lepšie vysvetliť").
- Top row: Skip at the right on every step, Back at the left from the second step, both
  the quiet text link (Buttons) with a 44 px hit area. Back returns one step and keeps
  what was entered; Skip ends the welcome with the defaults (local, the current
  vocabulary, the name left as it is). The restore links sit in the step that offers
  restoring, as cards or the same quiet links.
- Misty speaks (`MistySays` in the welcome): the only way Misty says something during the
  welcome, a bubble of the sheet's glass right above him at his home at the bottom
  centre, one short sentence (two lines at most at 390), `role="status"`; it comments the
  step, it never asks the step's question (the panel does). On the first step Misty sits
  in the middle and the panel with the language question sits under him; from the
  second step he is home and the bubble speaks.
- Misty's notices after the welcome (`MistyNotice`: the AI is ready, the vocabulary
  grew) are the same bubble glass (refine-5, 2026-12-19), with a close bead; never the
  toast's pill nor the panel fill.
- Start step "Ako chceš začať?" (owner, 2026-12-19): the two cards are a choice, not
  buttons that leave; "Vytvoriť nový profil" is picked on arrival. Under the cards the
  picked card's content:
  - New: the 15 px dim line "Toto bude tvoj hlavný profil na zariadení. Neskôr môžeš
    pridať profily detí, každý s vlastným priestorom, zálohované spolu s týmto hlavným
    profilom." and "Ako ťa mám volať?" with the name field (Input with confirm); the
    bead goes on to the vocabulary step. The separate name step is gone.
  - Restore: the login name field, then the password field with the confirm bead
    (Input with confirm, one form) - the relay restore at the default relay, then its
    version list; under it one 15 px line "Obnoviť dáta zo záložného súboru." whose
    words "záložného súboru" are a text link that opens the file picker. When own
    storage providers are configured, a second such line links "z vlastného úložiska".
  - The new-profile drop animates: every few seconds the face melts into a plus and
    back (a liquid morph, about 0.6 s each way). The restore drop turns slowly clockwise
    (no bob); its yellow and blue meet on an irregular, wavy edge that drifts, now more
    yellow, now more blue; the blue is a clear blue, not teal. Both stop with reduced
    motion and on the still tier.
- Tour, the last step (owner, 2026-12-19): "Poďme na to" / "Getting started" follows the
  local or account choice (the choices are already kept) and its Začať / Start opens the
  app. One short line per place, the place's own app icon at its left (the `.adds` list
  of the account step): the feelings on home and that a tap notes one; Misty at the
  bottom for a new entry and its kinds; the magnifier for search and filters; the
  journal; the study; games and activities; holding a button shows what it does, holding
  a feeling its card. No pictures. Misty says one line ("Zvyšok objavíme spolu, krok za
  krokom."). A restore ends the welcome without it.
- Own relay address (owner, 2026-12-19): not allowed yet - the "own server" switch and
  the address field are hidden everywhere (welcome restore, Settings relay); the code
  stays, behind one flag marked as not allowed yet, and the default relay is used.
- Why: one frame for every step is learned once; a quiet way back and out keeps the
  welcome from feeling like a form; Misty's remarks never compete with the question.

## Motion

- Only the liquid moves. UI fades or springs for 200-300 ms (`--dur-fast`,
  `--dur-base`). Every loop stops with reduced motion and on the still tier
  (`liquid-interaction.md`).

## Design artifact

One chained Design artifact on claude.ai, "FeelTuner design", shows the manual, the
body page and every audited area for the owner to review after the queue ran: a section
per design plan, one new version per plan, the rejected variants next to the chosen
one. Why one: the owner reviews the design as a whole, and a later section can point
at an earlier one. The repository stays the source of truth: this file and the plans
hold every decision; the artifact shows them. The first design plan records the URL
here and in the `Design artifact:` header of the later design plans, which continue it.

URL: https://claude.ai/artifact/MA5BEppr2cwpuo3UwqGTNc (created by ds-05, 2026-12-17).
Live catalogue in the app: `#/design` (not in the menu; linked from Settings > About),
built from the real components.

## Inventory

Where the app breaks the manual today (2026-12-17, `src/app`), file -> what to replace.
Later plans replace these and strike them here.

- **Ranges and scales, four looks**: `DropScale` growing balls with a 1.12 pick
  (`kinds/BodyRecord`, `kinds/IntimateRecord`, `kinds/PartnerRecord`,
  `kinds/PeopleRecord`, `Composer` pain); a `×` clear that appears only after a pick
  shifts the row (`kinds/PartnerRecord`, `kinds/PeopleRecord`); day rating as ten digit
  chips 2-2.6rem (`kinds/DayRecord`); digit chips 2.75rem (`Compass`); native range
  (`EntrySheet` with a growing DropDot, ~~`City` scrubber~~, `SoundSettings`). -> ds-07.
- ~~**Choices that resize on pick**: `HomeDrops`, `FinderDrops`~~ now fade only (design-fix-2).
- ~~**Choice lists**: `LanguagePicker`~~ replaced by `ChoicePanel` (ds-06); it was the
  only searchable list. -> ds-06 choice panel. Native selects left (ds-18):
  `JournalEntries` filters (family, feeling, tag, area, period) -> design-fix-3.
- **Tabs not on the `.seg` track**: ~~`SearchPanel`~~ (refine-5), ~~`WhatNow`~~ (chip rows),
  `kinds/BodyRecord`, ~~`kinds/PartnerRecord`, `kinds/PeopleRecord`~~ (design-fix-4), ~~`Stats`~~ (aria-pressed chips). Only `Journal` uses `.seg`.
- **Own cards**: `FirstRun` `.card`/`.choice`, ~~`WhatNow` `.safety`~~ (refine-5: the card recipe) (`.step`, `.anchor-card` done),
  `KidLog` faces, `ProfileList` `.who`, `JournalEntries` rows, `Collection` shelf, `Jar`,
  `MistyIntro`, `AiSettings` confirm, `PeopleNews` `.help`.
- **Sheets and panels**: ~~`Sheet` itself~~ (now `--r-sheet`, `--sheet-fill`); own panels in
  ~~`SearchPanel`~~ (refine-5), ~~`kinds/DiaryRecord`~~, ~~`Composer`~~ (refine-5, 2026-12-19: its full-screen
  meaning and body panels and the after-log are steps of the `#/new` route under the page
  header, not overlays, so they stay on `--panel-fill`), ~~`HomeDrops` `.after`~~.
- **Text inputs**: own fields in ~~`AreaChips` `.other`~~, `FirstRun` `.pill`,
  ~~`SearchPanel` `.phrase`~~ (refine-5), ~~`Composer` panel input~~ (the global field);
  ~~copies of the search pill's CSS in `BodySpotPanel` and `ChoicePanel`~~ (refine-5: `SearchPill`).
- ~~**Text sizes in rem**: `ChipGroup` `.hint`, `MistySays` `.chips li`, `QuickMixer`
  `.blend`~~ (refine-5: `--fs-meta`, `--fs-label`).
- ~~**Picked day as a border**: `CyclePage`~~ (refine-5: the selected look, as `Collection`).
- ~~**Toggle**: plain checkboxes in `People`, `ShareLevelPicker`, `WhatNow`~~, also
  `CyclePage`; native radios in `RelaySettings` versions (refine-5: toggles in a
  settings row, the versions a chip radiogroup).
- **Toasts**: ~~`Toast`, `RewardMoment`~~ now the sheet fill (design-fix-2b); ~~look-alike `MistyNotice`~~ (refine-5: Misty's bubble glass).
- **Messages in feeling hues** (ds-19): red errors and statuses in `BodyPage`,
  `BoundaryNow`, `People` (`.help-msg`, `.btn.alarm`, `.btn.danger`, calm `.status`),
  ~~`kinds/DiaryRecord`~~, `Composer`, `HomeDrops`; feeling drops on buttons in `People`;
  a dashed empty box in `BodyPage` -> design-fix-4.
- **Settings, profile, help, first run** (ds-20) -> design-fix-5: feeling drops as
  section marks (`Settings`, `LookSettings`, `InstallSettings`, `Help` topics); 16 px
  hints and labels where 13 belongs (eight `*Settings`, `ProfileChooser`, `FirstRun`);
  cards in the settings folds (`AiSettings`, `RelaySettings`, `StorageSettings`); calm
  text, boxes and borders (`RelaySettings`, `AiSettings`, `ProfileChooser`, `FirstRun`,
  `PinPad`, `Me`); `PinPad` keys and slots; `FirstRun` `.skip` text button and `h2`.
- **Articles, talk, park, compass, collection, sandbox** (ds-21) -> design-fix-6: an own
  search field and a card per article (`ArticlesPage`); the article title twice
  (`ArticlesPage`, `Markdown` `h5`); `aria-pressed` chips for the talk mode and a
  secondary as the only action (`QuestionGame`, `ParkThoughts`, `Compass`); five pills
  per parked thought (`ParkThoughts`); digit chips (`Compass`); red errors and text
  focus outlines (`ParkThoughts`, `Compass`); 16 px section titles, a picked day as a
  fill, a card per blend (`Collection`); three primaries in the meaning panel
  (`Composer`, seen in the sandbox); two pills inline in `People` "pair again" rows.
- **Tokens missing**: no pill radius or chip height token (999px, 40px literals); the
  card's 0.08 fill and 0.18 border are literals.

### Buttons to the one glass (2026-12-18)

The shared recipe, rim and press live in `theme.css` (`.glass`, `.btn`, `.chip`, `.seg`,
`.glass.key`), `rim.ts` and `press.ts` (ow-07). Every control below moves to one of them
and drops its own border, background, radius, shadow and hover; the plan strikes its line.

- ~~ow-08 (home, sheets, first run): `Home` `.bead` links (icon pills); `FinderDrops`
  `.need` (own pill); `SearchPanel` `.close` (own round); `ChoicePanel` `.trigger`,
  `.clear`, `.secondary` (own pills and round); `ChipGroup` `.band .chip` (fill and line
  overridden, highlight lost); `MistyNotice` close `×` (own round, a glyph); `FirstRun`
  `.choice`, `.confirm`; `PinPad` `.key` (-> `.glass.key`, 64 px); `ArticleOffer` read
  and `.later` (unstyled buttons); `RewardMoment` `.moment` (the toast itself is a tap
  target: its action becomes a pill)~~ done (ow-08); `FirstRun` `.confirm` was already the bead, `RewardMoment` keeps its tap-to-dismiss surface and gains a small close bead instead of a pill (the message has no action).
- ~~ow-09 (composer, records, journal): `SourceChips` `.plus`/`.minus` and `.small`
  (chip fill and size overridden); `kinds/DayRecord` `.closed` (a fold-like row button);
  `kinds/PartnerRecord`, `kinds/PeopleRecord` tabs (check they sit on `.seg`);
  `JournalEntries` `.open` and `.remove`; `AnchorShelf` open (unstyled button);
  `WhatNow` tabs; `Stats` range (on `.seg`, check overrides); `City` `.cta`.~~ done
  (ow-09): `SourceChips` signs are `aria-pressed` chips (the `+`/`-` stays in the text),
  the dashed `.soft` and `.small` looks are gone (also `AreaChips`); `DayRecord` `.closed`
  is a `.btn`; `City` `.cta` lost its override; the tabs and `Stats` range were already
  on `.seg`, `JournalEntries` `.remove` already a `GlassBead`. Left as rows: `AnchorShelf`
  open and `JournalEntries` `.open` (the body of a list row, like `.row`).
- ~~ow-10 (settings, profile, people, pages): `HelpLink` `.help` (must be the small bead);
  `Help` `.more` and topic links; `ArticlesPage` article links; `QuestionGame` tabs;
  `LookSettings` (on `.seg`, check); `Collection` `.btn` link; `ParkThoughts` actions;
  `Design` toc chips (links as `.chip`).~~ done (ow-10): `HelpLink` is the small
  `GlassBead` link; the rest was already on `.btn`, `.chip` or `.seg` (only layout
  overrides such as `align-self` remain). Left as rows: the `Help` topic and search-hit
  links and the `ArticlesPage` article links (list rows in a card, like `.row`);
  `Profiles` `.drop.pick` is a feeling-hue drop.
- ~~ow-11 .. ow-14 (body): `BodyMap`, `BodyPage` `.chip.whole`~~ done (ow-14): `BodyMap` is deleted;
  the whole-body chip is in `BodyEditor`.
- Exceptions, kept with their reason: the feeling drops (`HomeDrops`, `FinderDrops`
  results, `Composer` `.drop`, `QuickMixer` `.drop`, `Profiles` `.drop`, `KidLog` `.face`,
  `Collection` `.day`, `City` `.spot`) are the liquid, not glass (Feeling drop); Misty
  (`Dock` `.drop`, `MistyIntro` `.misty`) has his own physics; the liquid toggle's knob
  (`LiquidToggle`) flows instead of wobbling; list rows (`MenuDrawer` `.item`/`.name`,
  `JournalEntries` `.row`, `BodyPage` `.row`, `ParkThoughts` `.thought`, `ProfileList`
  `.who`, `ChoicePanel` option rows, `SupportCards` `.card`) are rows or cards, not
  buttons; body regions and the slider thumb are their own controls; links inside prose
  (`Markdown`, `a.inline`) stay underlined text; `Lab` is a developer page.
