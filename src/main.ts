import '@fontsource-variable/inter';
import './app/theme.css';
import { mount } from 'svelte';
import App from './app/App.svelte';
import { initFirstRun } from './app/first-run.svelte';
import { initInstall } from './app/install.svelte';
import { initProfiles } from './app/profile-state.svelte';
import { applyMotion } from './gfx/motion';

async function start(): Promise<void> {
  applyMotion();
  initInstall();
  await initProfiles();
  await initFirstRun();
  const target = document.getElementById('app')!;
  target.replaceChildren();
  mount(App, { target });
}

void start();
