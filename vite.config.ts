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
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'favicon.svg'],
      manifest: {
        name: 'FeelTuner',
        short_name: 'FeelTuner',
        description: 'Tune into how you feel.',
        theme_color: '#0b0d14',
        background_color: '#0b0d14',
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
      // The AI worker and its runtime are fetched only after the opt-in, never precached for everyone.
      // Once fetched they stay in their own cache, so the model also works offline; deleting the model clears it.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        globIgnores: ['**/worker-*.js'],
        runtimeCaching: [{ urlPattern: /\/assets\/(worker-|ort-wasm)/, handler: 'CacheFirst', options: { cacheName: 'feeltuner-ai' } }],
      },
    }),
  ],
  worker: { format: 'es' },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
