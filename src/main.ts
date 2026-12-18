import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import './app/theme.css';
import './app/motion.css';
import { mount } from 'svelte';
import App from './app/App.svelte';
import { initFirstRun } from './app/first-run.svelte';
import { initInstall } from './app/install.svelte';
import { initProfiles } from './app/profile-state.svelte';
import { applyMotion } from './gfx/motion';
import { initTheme } from './app/theme-state.svelte';
import { finishRedirect } from './storage';
import { redirectResult } from './app/StorageSettings.svelte';

async function start(): Promise<void> {
  applyMotion();
  await initTheme();
  initInstall();
  // Before the router reads the hash: a provider's answer is cleaned out of the URL here.
  redirectResult.error = (await finishRedirect())?.error;
  await initProfiles();
  await initFirstRun();
  const target = document.getElementById('app')!;
  target.replaceChildren();
  mount(App, { target });
}

void start();
