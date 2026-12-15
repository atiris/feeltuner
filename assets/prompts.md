# Image prompts

Prompts for the owner's image model. Until a file exists at its path, the app uses a
generated placeholder (`npm run icons`). Deep ink background colour: `#0b0d14`.
No text, letters or logos in any image.

## App icon

- File: `public/icons/icon-512.png` (512x512, also export 192x192 as `icon-192.png`)
- Transparency: none, opaque square
- Prompt: "App icon, a single luminous water drop centered on a deep ink-blue background
  (#0b0d14). The drop is round and slightly flattened, glassy, refracting soft light,
  with a thin spectral rim (cyan, violet, warm amber) and a small bright specular
  highlight at the upper left. Soft glow, minimal, calm, no text, no border."

## Maskable icon

- File: `public/icons/icon-maskable-512.png` (512x512)
- Transparency: none; the background fills the whole square
- Prompt: "Same drop and style as the app icon, but smaller: the drop occupies only the
  central 60% of the canvas (safe zone for circular masks); the deep ink background
  (#0b0d14) extends to all edges. No text."

## Social preview

- File: `public/social-preview.png` (1200x630)
- Transparency: none
- Prompt: "Wide banner, deep ink-blue background (#0b0d14) with fine grain. On the right
  third a single luminous water drop with a soft spectral rim; flowing streams of
  coloured liquid (teal, amber, rose, violet) curl gently from it toward the left,
  mixing where they meet. Large calm empty area on the left for a title added later.
  No text, no people."

## Kids onboarding set

Four scenes, 1080x1080, PNG, opaque, in `public/onboarding/`. Shared style for all:
"Soft rounded children's illustration, deep ink-blue night sky, glowing pastel colours.
The hero is a friendly water drop with two large round eyes and a small smile - no
nose, no ears, no heads, no brains, no human figures. The city is made of districts of
coloured liquid (warm yellow, calm teal, rose, soft violet, blue), each a gentle pool
with little glowing buildings. No text."

1. `kids-1-meet.png` - "The drop wakes up on a hill above the quiet liquid city and
   waves at the viewer."
2. `kids-2-districts.png` - "The drop floats over the city; each district glows in a
   different colour, joyful yellow, calm teal, shy rose, stormy violet."
3. `kids-3-tune.png` - "The drop touches one coloured pool and its own colour slowly
   changes to match, small sparkles around it."
4. `kids-4-friend.png` - "The drop rests in a cosy glowing pool at night, content,
   eyes half closed, the city lights twinkling behind."
