import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// FEELTUNER_BASE: set to "/feeltuner/" for GitHub Pages project sites, "/" otherwise.
const base = process.env.FEELTUNER_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    svelte(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'favicon.svg'],
      manifest: {
        name: 'FeelTuner',
        short_name: 'FeelTuner',
        description: 'Tune into how you feel.',
        theme_color: '#f7f0e2',
        background_color: '#f7f0e2',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // The service worker (src/sw.ts) also handles relay pushes. The AI worker and its runtime are never
      // precached for everyone: they are fetched only after the opt-in. Language catalogs (emitted .json) are
      // not precached either: the worker caches a catalog on first use.
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['**/worker-*.js'] },
    }),
  ],
  worker: { format: 'es' },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
