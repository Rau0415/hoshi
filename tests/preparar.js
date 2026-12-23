// Se carga antes que cada prueba: prepara Node para ejecutar el código real de la app.
import { registerHooks } from 'node:module';

process.env.TZ = 'Europe/Madrid'; // las fechas, como en el iPhone (GitHub va en UTC)

// Vite deja importar los .json tal cual; Node pide indicar que son JSON
registerHooks({
  load(url, contexto, siguiente) {
    return siguiente(url, url.endsWith('.json') ? { ...contexto, importAttributes: { type: 'json' } } : contexto);
  },
});

// IndexedDB en memoria: cada archivo de pruebas empieza con una base de datos vacía
await import('fake-indexeddb/auto');
