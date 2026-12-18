# Themes: light, dark, standard and high contrast

Owner (2026-12-18, verbatim): "tiež si neviem celkom predstaviť to tmavšie pozadie.. spravme
teda aj svetlú / tmavú tému a špeciálny kontrastný režim (teda 4 témy) pričom bude v
nastaveniach prepínač témy: svetlá, automatická, tmavá, a potom kontrast štandardný a vysoký -
sprav na to plány, chcem aby defaultný režim mal svetlé pozadie (asi svetlejšie ako teraz) a
tmavé texty. ale aby bolo možné zvoliť aj tmavý režim."

It replaces the earlier fix of the contrast audit (`.research/requirements-check/contrast.md`)
by darkening the glass under white text: the owner could not picture the darker look.

## What

- Four themes: {light, dark} x {standard, high contrast}. **Light standard is the default**
  on every new device: a light, sunny liquid background, lighter than the 2026-12-18 one,
  and dark text.
- Settings > Look, two segmented switches:
  - Theme / Téma: Light / Auto / Dark (Svetlá / Automatická / Tmavá). Auto follows the
    system's `prefers-color-scheme` and changes live when the system changes.
  - Contrast / Kontrast: Standard / High (Štandardný / Vysoký).
- High contrast is on when the switch says High, or when the theme is Auto and the system
  asks for more contrast (`prefers-contrast: more`). Why: Auto means "follow my system", and
  a person who asked their system for more contrast needs it here too; the system can only
  raise the contrast, never lower a High the person chose. With Light or Dark picked by
  hand, only the switch decides.
- First run asks nothing about the theme: it starts light (owner's default); Auto is an
  option, not the default.
- The choice belongs to the device, not to a profile, like the language and "Less motion".
  Why: it answers the screen and the room, and it must already apply before any profile is
  open (first run, profile chooser, PIN pad). A guest cannot change it.
- It applies before the first paint (no flash of the other theme on start) and the theme
  colour of the browser bar follows it.

## Contrast targets

Measured over the real WebGL background (the method of `contrast.md`: text made
transparent, 3 frames, median per frame, worst frame), at 390x844 and 1440x900:

- Standard: WCAG AA - 4.5:1 for text, 3:1 for text from 24 px (19 px bold) and for icons.
- High: 7:1 for text and placeholders, 4.5:1 for large text and icons.
- Disabled controls: their label at opacity 0.6 still reaches 3:1 (owner read the 0.4
  labels as unreadable).
- The keyboard focus ring reaches 3:1 against its surroundings in every theme.

## What stays in every theme

The owner approved: the bottom row of glass beads ("tlačidlá dole ... sú ok"), the basic
emotion drops ("základné emócie sú ok") and the soap-bubble rim ("#37 nemeň"). Their shape,
size, glass highlight, rim stretch, spring, wobble and placement are the same in all four
themes. Only colours change, and only where legibility needs it: the bead keeps its clear
glass fill (white 0.09), its border and icon stroke follow the theme's ink (dark lines on light, light lines on dark), and the feeling
drops keep their family hue while lightness and chroma follow the theme so they stand out
from the background. Every family stays recognisable by hue in both themes
(`emotion-model.md`, families).

## Looks

- Light: the liquid is a clear, warm, sunny surface (pale cream base, soft amber, peach,
  lemon and green fields); text is dark ink; glass is frosted white with a thin dark rim.
  "Selected" is the theme's solid surface: dark ink with light text.
- Dark: an evening version of the same liquid (deep ink base, the same hues dimmed so light
  text reads on them); glass is dark tinted; "selected" is solid white with dark ink.
- High contrast: the same theme with calmer, flatter fields (less chroma and less
  lightness swing under text), denser glass under text and stronger text tokens; the liquid
  still moves.

Why light by default: the owner's picture of the app is a sunny surface with dark text; the
dark glass fix made it heavy. Why four and not a free colour choice: each one is measured,
and a free choice could not be.
