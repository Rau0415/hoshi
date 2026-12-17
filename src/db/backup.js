// Copia de seguridad: exporta toda la base de datos a JSON y la restaura.
// Las imágenes (Blob) se guardan dentro del JSON como texto base64.
import { db } from './db.js';

const APP = 'hoshi';
const FORMATO = 1; // versión del formato del archivo de copia

// ---------- Blobs <-> base64 ----------

// Convierte un Blob en { __blob, tipo, base64 } para poder meterlo en un JSON
function blobABase64(blob) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      // El resultado es "data:image/jpeg;base64,XXXX": nos quedamos con XXXX
      const base64 = String(lector.result).split(',')[1];
      resolve({ __blob: true, tipo: blob.type, base64 });
    };
    lector.onerror = () => reject(lector.error);
    lector.readAsDataURL(blob);
  });
}

function base64ABlob({ tipo, base64 }) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: tipo });
}

// Recorre los campos de una fila y convierte los Blob (y al revés al importar)
async function serializarFila(fila) {
  const copia = { ...fila };
  for (const [campo, valor] of Object.entries(copia)) {
    if (valor instanceof Blob) copia[campo] = await blobABase64(valor);
  }
  return copia;
}

function deserializarFila(fila) {
  const copia = { ...fila };
  for (const [campo, valor] of Object.entries(copia)) {
    if (valor && typeof valor === 'object' && valor.__blob) copia[campo] = base64ABlob(valor);
  }
  return copia;
}

// ---------- Exportar ----------

/** Crea el objeto de copia con todas las tablas. */
export async function crearCopia() {
  const tablas = {};
  for (const tabla of db.tables) {
    const filas = await tabla.toArray();
    tablas[tabla.name] = await Promise.all(filas.map(serializarFila));
  }
  return {
    app: APP,
    formato: FORMATO,
    versionBD: db.verno, // versión del esquema de Dexie al exportar
    exportado: new Date().toISOString(),
    tablas,
  };
}

/**
 * Genera el archivo .json y lo entrega:
 * - en el iPhone, con la hoja de compartir (permite "Guardar en Archivos");
 * - en el ordenador, como descarga normal.
 */
export async function exportarCopia() {
  const copia = await crearCopia();
  const fecha = copia.exportado.slice(0, 10);
  const nombre = `hoshi-copia-${fecha}.json`;
  const archivo = new File([JSON.stringify(copia)], nombre, { type: 'application/json' });

  const esMovil = window.matchMedia('(pointer: coarse)').matches;
  if (esMovil && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Copia de Hoshi' });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // el usuario cerró la hoja de compartir
      // Si falla por otro motivo, probamos con la descarga normal
    }
  }

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Importar ----------

/**
 * Lee un archivo de copia y comprueba que es válido.
 * Devuelve la copia y un resumen para mostrar antes de confirmar.
 */
export async function leerCopia(archivo) {
  let copia;
  try {
    copia = JSON.parse(await archivo.text());
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  if (copia?.app !== APP || typeof copia.tablas !== 'object') {
    throw new Error('El archivo no es una copia de Hoshi.');
  }
  if (copia.formato > FORMATO) {
    throw new Error('La copia es de una versión más nueva de la app. Actualiza Hoshi antes de importarla.');
  }
  const entrenos = (copia.tablas.workouts ?? []).filter((w) => w.type).length;
  return { copia, resumen: { exportado: new Date(copia.exportado), entrenos } };
}

/** Sustituye TODOS los datos actuales por los de la copia (en una sola transacción). */
export async function restaurarCopia(copia) {
  // Solo se restauran tablas que existen en el esquema actual
  const tablas = db.tables.filter((t) => Array.isArray(copia.tablas[t.name]));
  await db.transaction('rw', db.tables, async () => {
    // Si algo falla dentro de la transacción, Dexie deshace todo: no se pierden datos
    for (const tabla of db.tables) await tabla.clear();
    for (const tabla of tablas) {
      await tabla.bulkPut(copia.tablas[tabla.name].map(deserializarFila));
    }
  });
}
