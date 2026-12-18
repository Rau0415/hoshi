// Configuración para generar los iconos PNG a partir de public/icon.png
// (recorte de senku-piedra.jpg: el ojo rojo de Senku saliendo de la piedra).
// Uso: npm run icons
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // Sin márgenes: la imagen ocupa todo el icono (el iPhone redondea las esquinas solo)
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0 },
    apple: { ...minimal2023Preset.apple, padding: 0 },
  },
  images: ['public/icon.png'],
});
