import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  build: { target: 'es2022' },
  plugins: [
    react(),
    VitePWA({
      // An update waits for the button on Home, so it never interrupts a session.
      registerType: 'prompt',
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,csv}'],
        // Alphabets the app never shows.
        globIgnores: ['**/inter-{cyrillic,greek,vietnamese}*'],
      },
      manifest: {
        name: 'study hanzi',
        short_name: 'study hanzi',
        description: 'Hanzi flashcards with spaced repetition',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F1E7',
        theme_color: '#F6F1E7',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', env: { TZ: 'America/New_York' } },
})
