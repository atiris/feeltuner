// Generates placeholder PWA icons (a luminous drop on deep ink). Replaced later by
// the owner's artwork at the same paths (see assets/prompts.md).
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

mkdirSync('public/icons', { recursive: true });

function svg(size, scale) {
  const c = size / 2;
  const r = size * 0.5 * scale;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs>
    <radialGradient id="g" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="#f4fbff"/>
      <stop offset="0.45" stop-color="#7fd3e8"/>
      <stop offset="1" stop-color="#3a5bd9"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="#0b0d14"/>
  <ellipse cx="${c}" cy="${c * 1.04}" rx="${r * 0.62}" ry="${r * 0.56}" fill="url(#g)"/>
  <ellipse cx="${c - r * 0.2}" cy="${c - r * 0.18}" rx="${r * 0.16}" ry="${r * 0.09}" fill="#ffffff" fill-opacity="0.8"/>
</svg>`);
}

const jobs = [
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['icon-maskable-512.png', 512, 0.7],
];
for (const [name, size, scale] of jobs) {
  await sharp(svg(size, scale)).png().toFile(`public/icons/${name}`);
}
