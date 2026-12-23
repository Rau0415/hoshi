import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Ruta donde GitHub Pages publica la app: https://<usuario>.github.io/hoshi/
// Si el repositorio se llama de otra forma, cambia 'hoshi' por su nombre.
const BASE = '/hoshi/';

export default defineConfig({
  base: BASE,
  // host: true permite abrir el servidor de desarrollo desde el iPhone en la misma wifi
  server: { host: true },
  plugins: [
    react(),
    VitePWA({
      // El service worker se actualiza solo cuando se publica una versión nueva
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Hoshi',
        short_name: 'Hoshi',
        description: 'App personal',
        lang: 'es-ES',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d0d0f',
        theme_color: '#0d0d0f',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Archivos que se guardan en caché para funcionar sin conexión (incluye fuentes)
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,svg,woff2}'],
        // icon.png es solo la imagen de origen de los iconos (pesa mucho): no hace falta en caché
        // ni los alfabetos que Hoshi no usa (las letras .woff son solo para navegadores antiguos)
        globIgnores: ['icon.png', '**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2',
          // Las fotos anchas del PC: el iPhone no las usa, así que no las descarga
          'assets/banner-*.jpg'],
        // En el PC se guardan la primera vez que se ven
        runtimeCaching: [{
          urlPattern: /\/assets\/banner-.*\.jpg$/,
          handler: 'CacheFirst',
          options: { cacheName: 'banners', expiration: { maxEntries: 20 } },
        }],
      },
    }),
  ],
});
