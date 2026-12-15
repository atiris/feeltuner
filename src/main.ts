import '@fontsource-variable/inter';
import './app/theme.css';
import { mount } from 'svelte';
import App from './app/App.svelte';
import { initFirstRun } from './app/first-run.svelte';
import { initProfiles } from './app/profile-state.svelte';

async function start(): Promise<void> {
  await initProfiles();
  await initFirstRun();
  mount(App, { target: document.getElementById('app')! });
}

void start();
