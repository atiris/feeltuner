import { describe, expect, it } from 'vitest';
import { resolveLook, type ContrastSetting, type ThemeSetting } from './theme-state.svelte';

// System columns: light, light+more, dark, dark+more. Cells: theme/contrast, l|d and s|h.
const TABLE: [ThemeSetting, ContrastSetting, string, string, string, string][] = [
  ['light', 'standard', 'ls', 'ls', 'ls', 'ls'],
  ['light', 'high', 'lh', 'lh', 'lh', 'lh'],
  ['auto', 'standard', 'ls', 'lh', 'ds', 'dh'],
  ['auto', 'high', 'lh', 'lh', 'dh', 'dh'],
  ['dark', 'standard', 'ds', 'ds', 'ds', 'ds'],
  ['dark', 'high', 'dh', 'dh', 'dh', 'dh'],
];
const SYSTEMS = [
  { dark: false, more: false },
  { dark: false, more: true },
  { dark: true, more: false },
  { dark: true, more: true },
];

describe('resolveLook', () => {
  const cases = TABLE.flatMap(([t, c, ...cells]) => cells.map((cell, i) => [t, c, SYSTEMS[i]!, cell] as const));

  it.each(cases)('%s / %s on %o is %s', (themeSetting, contrastSetting, system, cell) => {
    expect(resolveLook(themeSetting, contrastSetting, system)).toEqual({
      theme: cell[0] === 'd' ? 'dark' : 'light',
      contrast: cell[1] === 'h' ? 'high' : 'standard',
    });
  });
});
