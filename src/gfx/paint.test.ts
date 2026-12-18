import { describe, expect, it } from 'vitest';
import type { Lab } from './color';
import { labHue, mixPaint, toHex } from './paint';

const srgbToLab = ([r, g, b]: [number, number, number]): Lab => {
  const lin = [r, g, b].map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
  const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
  const s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const deltaE = (a: Lab, b: Lab): number => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const START: Lab = srgbToLab([0.9, 0.5, 0.2]);

describe('mixPaint', () => {
  it('yellow, yellow, red, white is about #EB7A29', () => {
    const mix = mixPaint(START, ['yellow', 'yellow', 'red', 'white']);
    const target = srgbToLab([0xeb / 255, 0x7a / 255, 0x29 / 255]);
    expect(deltaE(mix, target), toHex(mix)).toBeLessThan(10);
  });

  it('red and blue read purple, not grey', () => {
    const mix = mixPaint(START, ['red', 'blue']);
    expect(labHue(mix)).toBeGreaterThan(300);
    expect(labHue(mix)).toBeLessThan(360);
    expect(Math.hypot(mix[1], mix[2])).toBeGreaterThan(0.08);
  });

  it('black darkens, white lightens, no drops keeps the start', () => {
    expect(mixPaint(START, [])).toEqual(START);
    expect(mixPaint(START, ['red', 'black'])[0]).toBeLessThan(mixPaint(START, ['red'])[0]);
    expect(mixPaint(START, ['red', 'white'])[0]).toBeGreaterThan(mixPaint(START, ['red'])[0]);
  });
});
