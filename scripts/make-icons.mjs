// Renders the PWA icons from public/favicon.svg (the app logo).
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

mkdirSync('public/icons', { recursive: true });
const logo = readFileSync('public/favicon.svg');
const raster = (size) => sharp(logo, { density: 576 }).resize(size, size).png().toBuffer();

// background = null keeps the logo's transparent corners; otherwise the logo sits
// centred at `scale` on a solid square (maskable and apple-touch need no transparency).
async function icon(name, size, scale, background) {
  const target = `public/icons/${name}`;
  if (!background) {
    await sharp(await raster(size)).toFile(target);
    return;
  }
  const inner = Math.round(size * scale);
  const pad = Math.floor((size - inner) / 2);
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: await raster(inner), left: pad, top: pad }])
    .png()
    .toFile(target);
}

await icon('icon-192.png', 192, 1, null);
await icon('icon-512.png', 512, 1, null);
await icon('icon-maskable-512.png', 512, 0.66, '#ef6052');
await icon('apple-touch-icon.png', 180, 0.86, '#0b0d14');
