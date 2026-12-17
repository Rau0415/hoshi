// Configuración para generar los iconos PNG a partir de public/icon.svg
// Uso: npm run icons
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // Fondo negro en los iconos "maskable" (Android) y en el de Apple
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0d0d0f' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0d0d0f' } },
  },
  images: ['public/icon.svg'],
});
