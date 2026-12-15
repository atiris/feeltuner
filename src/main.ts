import '@fontsource-variable/inter';
import './app/theme.css';
import { mount } from 'svelte';
import App from './app/App.svelte';
import { applyLangSetting, type LangSetting } from './app/i18n.svelte';
import { initFirstRun } from './app/first-run.svelte';
import { initDock } from './app/dock-state.svelte';
import { getDb, getSetting } from './data/db';

async function start(): Promise<void> {
  let setting: LangSetting = 'auto';
  try {
    setting = (await getSetting<LangSetting>(await getDb(), 'language')) ?? 'auto';
  } catch {
    // Storage unavailable (private mode): fall back to the browser language.
  }
  applyLangSetting(setting);
  await initDock();
  await initFirstRun();
  mount(App, { target: document.getElementById('app')! });
}

void start();
