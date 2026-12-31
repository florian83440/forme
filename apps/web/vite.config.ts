import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const API_URL = 'http://localhost:3000'
const MAX_CACHED_FILE_BYTES = 3 * 1024 * 1024

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'Forme',
        short_name: 'Forme',
        description: 'Tes repas, tes séances et ta forme.',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#f47a32',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tout est gardé sur l'appareil, dessins et lecteur de codes compris.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        maximumFileSizeToCacheInBytes: MAX_CACHED_FILE_BYTES,
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@root': fileURLToPath(new URL('../..', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: { assetsInlineLimit: 0 },
  server: {
    // L'origine vue par l'API doit rester celle du navigateur.
    proxy: { '/api': { target: API_URL, changeOrigin: false } },
    fs: { allow: ['../..'] },
  },
  // Sans « css », Vitest vide les fichiers CSS : un test compare ceux de la charte.
  test: { include: ['test/**/*.test.ts'], css: true },
})
