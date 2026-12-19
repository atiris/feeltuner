import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  reporter: 'list',
  // WebGL pages are software-rendered here: more than four at once starve each other into timeouts.
  workers: 4,
  // A cold start in the parallel run (several WebGL pages at once) can take over the default 5 s.
  expect: { timeout: 15_000 },
  use: { baseURL: `http://127.0.0.1:${PORT}`, serviceWorkers: 'allow' },
  // Tests run against the production build: the PWA and offline cache only exist there.
  // Its own strict port, so another preview of the project (Vite's command lock) never blocks the run.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://127.0.0.1:${PORT}`,
    // Every storage provider is the in-memory fake, so no consent page is ever opened.
    env: { VITE_STORAGE_FAKE: '1', VITE_OWN_RELAY: '1' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
});
