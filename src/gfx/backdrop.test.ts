import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PALETTES, backdropColors, mixColors } from './backdrop';
import { FAMILIES, oklchToOklab, oklabToSrgb, retone, type Lab } from './color';

const css = readFileSync(new URL('../app/theme.css', import.meta.url), 'utf8');

/** The declarations of the first rule with exactly this selector. */
function block(selector: string): string {
  const at = css.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf('}', at));
}
const num = (text: string, name: string): number | undefined => {
  const m = text.match(new RegExp(`${name}:\\s*([\\d.]+)`));
  return m ? Number(m[1]) : undefined;
};
const tones = {
  light: { l: num(block(':root'), '--family-l')!, c: num(block(':root'), '--family-c')! },
  dark: {
    l: num(block("[data-theme='dark']"), '--family-l')!,
    c: num(block("[data-theme='dark']"), '--family-c')!,
  },
};
const hues = Object.fromEntries(FAMILIES.map((f) => [f, num(css, `--hue-${f}`)!]));

/** OKLab to linear sRGB, not clamped. */
function linear([l, a, b]: Lab): number[] {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** Gamma-encoded sRGB back to OKLab. */
function toLab(rgb: number[]): Lab {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363449363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const hueOf = ([, a, b]: Lab): number => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
const hueGap = (x: number, y: number): number => Math.abs(((x - y + 540) % 360) - 180);

describe('backdrop palettes', () => {
  it('keeps every field and base inside sRGB across the whole wander', () => {
    for (const [name, p] of Object.entries(PALETTES)) {
      for (const dl of [-1, 1]) {
        for (const lab of [
          oklchToOklab(p.base.l + p.wander.base * dl, p.base.c, p.base.h),
          ...p.fields.flatMap(({ h, c }) => [-8, 8].map((dh) => oklchToOklab(p.field.l + p.wander.field * dl, c, h + dh))),
        ]) {
          for (const v of linear(lab)) {
            expect(v, name).toBeGreaterThanOrEqual(-1e-4);
            expect(v, name).toBeLessThanOrEqual(1 + 1e-4);
          }
        }
      }
    }
  });

  it('makes the light liquid lighter than the 2026-12-18 one', () => {
    for (const p of [PALETTES['light-standard'], PALETTES['light-high']]) {
      expect(p.base.l).toBeGreaterThan(0.3);
      expect(p.field.l).toBeGreaterThan(0.66);
      expect(p.light).toBe(1);
    }
    expect(PALETTES['dark-standard'].light).toBe(0);
  });

  it('calms the high-contrast fields: less chroma and half the lightness wander', () => {
    for (const theme of ['light', 'dark'] as const) {
      const std = PALETTES[`${theme}-standard`];
      const high = PALETTES[`${theme}-high`];
      high.fields.forEach((f, i) => expect(f.c).toBeLessThanOrEqual(std.fields[i]!.c));
      expect(high.wander.field).toBeCloseTo(std.wander.field / 2);
    }
  });

  it('fades between two looks', () => {
    const a = backdropColors(0, PALETTES['dark-standard']);
    const b = backdropColors(0, PALETTES['light-standard']);
    expect(mixColors(a, b, 0)).toEqual(a);
    expect(mixColors(a, b, 1).base.map((v) => +v.toFixed(6))).toEqual(b.base.map((v) => +v.toFixed(6)));
    expect(mixColors(a, b, 0.5).light).toBe(0.5);
  });
});

describe('family colours per theme', () => {
  for (const [theme, tone] of Object.entries(tones)) {
    const shown = FAMILIES.map((f) => toLab(oklabToSrgb(oklchToOklab(tone.l, tone.c, hues[f]!))));

    it(`${theme}: each family keeps its own hue on screen`, () => {
      shown.forEach((lab, i) => expect(hueGap(hueOf(lab), hues[FAMILIES[i]!]!), FAMILIES[i]).toBeLessThan(6));
    });

    it(`${theme}: the families stay apart`, () => {
      let min = Infinity;
      shown.forEach((x, i) => shown.slice(i + 1).forEach((y) => (min = Math.min(min, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])))));
      // Threat (25) and obstacle (45) lie 20 degrees apart at one lightness, so their gap is
      // set by chroma: never below the dark look the owner approved.
      expect(min).toBeGreaterThanOrEqual(0.045);
    });
  }

  it('light pools are darker than the light liquid, dark pools lighter than the dark one', () => {
    expect(tones.light.l).toBeLessThan(PALETTES['light-standard'].field.l - 0.15);
    expect(tones.dark.l).toBeGreaterThan(PALETTES['dark-standard'].field.l + 0.15);
  });
});

describe('retone', () => {
  const lab = oklchToOklab(0.76, 0.15, 30);

  it('moves a pool to the new family tone and keeps its hue', () => {
    const out = retone(lab, tones.dark, tones.light);
    expect(out[0]).toBeCloseTo(0.76 + tones.light.l - tones.dark.l);
    expect(Math.hypot(out[1], out[2])).toBeCloseTo((0.15 * tones.light.c) / tones.dark.c);
    expect(hueOf(out)).toBeCloseTo(30);
  });

  it('goes back to where it was', () => {
    const back = retone(retone(lab, tones.dark, tones.light), tones.light, tones.dark);
    back.forEach((v, i) => expect(v).toBeCloseTo(lab[i]!));
  });

  it('leaves clear water alone', () => {
    const water: Lab = [0.86, -0.02, -0.04];
    expect(retone(water, tones.dark, tones.light)).toEqual(water);
  });
});
