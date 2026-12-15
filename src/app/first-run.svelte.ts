import { getDb, getSetting, setSetting } from '../data/db';
import { applyLangSetting, type LangSetting } from './i18n.svelte';
import { dock, saveSide } from './dock-state.svelte';
import type { Side } from './dock-math';

/** Whether the welcome overlay is showing; it opens once on a fresh device and from settings. */
export const firstRun = $state<{ open: boolean }>({ open: false });

async function put(key: string, value: unknown): Promise<void> {
  try {
    await setSetting(await getDb(), key, value);
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}

/** Opens the welcome when it was never finished or skipped on this device. */
export async function initFirstRun(): Promise<void> {
  try {
    firstRun.open = !(await getSetting<boolean>(await getDb(), 'firstRunDone'));
  } catch {
    firstRun.open = false;
  }
}

export const openFirstRun = (): void => {
  firstRun.open = true;
};

export function closeFirstRun(): void {
  firstRun.open = false;
  void put('firstRunDone', true);
}

export function chooseLanguage(setting: LangSetting): void {
  applyLangSetting(setting);
  void put('language', setting);
}

export function chooseSide(side: Side): void {
  dock.side = side;
  void saveSide(side);
}

export function chooseKids(kids: boolean): void {
  dock.kids = kids;
  void put('kids', kids);
}
