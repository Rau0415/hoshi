// Copia de seguridad: exporta toda la base de datos a JSON y la restaura.
// Las imágenes (Blob) se guardan dentro del JSON como texto base64.
import { db } from './db.js';
import { TABLAS_INTERNAS } from '../sync/config.js';
import { deserializarFila, serializarFila } from '../sync/serialization.js';

const APP = 'hoshi';
const FORMATO = 1; // versión del formato del archivo de copia

// Las tablas internas de la sincronización (cola, token…) no entran en la copia
const tablasDeDatos = () => db.tables.filter((t) => !TABLAS_INTERNAS.includes(t.name));

// ---------- Exportar ----------

/** Crea el objeto de copia con todas las tablas. */
export async function crearCopia() {
  const tablas = {};
  for (const tabla of tablasDeDatos()) {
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

// ---------- Resumen ----------

// Lo que se cuenta en el resumen de la copia, con su nombre en singular y plural
export const DATOS = [
  { id: 'entrenos', uno: 'entreno', varios: 'entrenos' },
  { id: 'marcas', uno: 'marca', varios: 'marcas' },
  { id: 'misiones', uno: 'misión', varios: 'misiones' },
  { id: 'animes', uno: 'anime', varios: 'animes' },
  { id: 'links', uno: 'link', varios: 'links' },
  { id: 'canciones', uno: 'canción', varios: 'canciones' },
  { id: 'gastos', uno: 'gasto', varios: 'gastos' },
  { id: 'suscripciones', uno: 'suscripción', varios: 'suscripciones' },
  { id: 'fechas', uno: 'fecha', varios: 'fechas' },
  { id: 'ideas', uno: 'idea', varios: 'ideas' },
];

/** Cuenta lo que hay guardado ahora mismo en el dispositivo. */
export async function contarDatos() {
  const [entrenos, marcas, misiones, animes, links, canciones, gastos, suscripciones, fechas, ideas] = await Promise.all([
    db.workouts.filter((w) => !!w.type).count(),
    db.marcas.count(),
    db.misiones.filter((m) => !m.borradaEn).count(),
    db.animes.count(),
    db.links.count(),
    db.canciones.count(),
    db.gastos.count(),
    db.suscripciones.count(),
    db.fechas.count(),
    db.ideas.count(),
  ]);
  return { entrenos, marcas, misiones, animes, links, canciones, gastos, suscripciones, fechas, ideas };
}

/** Cuenta lo mismo, pero dentro de una copia (para avisar antes de importarla). */
function contarCopia(tablas) {
  const t = (nombre) => tablas[nombre] ?? [];
  return {
    entrenos: t('workouts').filter((w) => w.type).length,
    marcas: t('marcas').length,
    misiones: t('misiones').filter((m) => !m.borradaEn).length,
    animes: t('animes').length,
    links: t('links').length,
    canciones: t('canciones').length,
    gastos: t('gastos').length,
    suscripciones: t('suscripciones').length,
    fechas: t('fechas').length,
    ideas: t('ideas').length,
  };
}

/** Texto como "12 entrenos, 41 animes y 3 links" (sin lo que está a cero). */
export function textoResumen(cuentas) {
  const partes = DATOS.filter((d) => cuentas[d.id] > 0).map(
    (d) => `${cuentas[d.id]} ${cuentas[d.id] === 1 ? d.uno : d.varios}`,
  );
  if (partes.length === 0) return 'ningún dato';
  if (partes.length === 1) return partes[0];
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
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
  return { copia, resumen: { exportado: new Date(copia.exportado), cuentas: contarCopia(copia.tablas) } };
}

/** Sustituye TODOS los datos actuales por los de la copia (en una sola transacción). */
export async function restaurarCopia(copia) {
  // Solo se restauran tablas que existen en el esquema actual
  const tablas = tablasDeDatos().filter((t) => Array.isArray(copia.tablas[t.name]));
  await db.transaction('rw', tablasDeDatos(), async () => {
    // Si algo falla dentro de la transacción, Dexie deshace todo: no se pierden datos
    for (const tabla of tablasDeDatos()) await tabla.clear();
    for (const tabla of tablas) {
      await tabla.bulkPut(copia.tablas[tabla.name].map(deserializarFila));
    }
  });
}
