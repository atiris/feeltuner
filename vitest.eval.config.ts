import { defineConfig } from 'vitest/config';

// Dev-only: `npm run eval:scenarios` runs the scenario fixtures through the local model.
// Never part of `npm test` (vite.config.ts includes only src/), check or the checkpoint.
export default defineConfig({
  test: {
    include: ['scripts/eval-scenarios.test.ts'],
    environment: 'node',
    testTimeout: 0,
    hookTimeout: 0,
  },
});
