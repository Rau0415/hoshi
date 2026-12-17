// Lógica de datos del apartado Gym: fechas, tipos de entreno y racha.
// Las pantallas solo llaman a estas funciones; así la lógica está en un único sitio.
import { differenceInCalendarWeeks, format, parseISO, startOfWeek, subWeeks } from 'date-fns';
import { db } from '../../db/db.js';

// ---------- Tipos de entreno ----------

// Un día tiene un único tipo. "id" es lo que se guarda en la base de datos.
export const TIPOS = [
  { id: 'push', nombre: 'Push', detalle: 'Pecho' },
  { id: 'pull', nombre: 'Pull', detalle: 'Espalda' },
  { id: 'legs', nombre: 'Legs', detalle: 'Pierna' },
  { id: 'upper', nombre: 'Upper', detalle: 'Tren superior' },
  { id: 'lower', nombre: 'Lower', detalle: 'Tren inferior' },
];

/** Nombre visible de un tipo ('push' → 'Push'). */
export const nombreTipo = (id) => TIPOS.find((t) => t.id === id)?.nombre ?? '';

// ---------- Fechas ----------

// Los días se guardan como texto 'YYYY-MM-DD' (fácil de comparar y sin líos de zona horaria)
export const claveDia = (fecha) => format(fecha, 'yyyy-MM-dd');
export const claveHoy = () => claveDia(new Date());
export const fechaDeClave = (clave) => parseISO(clave);
export const esClaveValida = (clave) => /^\d{4}-\d{2}-\d{2}$/.test(clave) && !isNaN(parseISO(clave));

// ---------- Entrenos ----------

/**
 * Devuelve el id del entreno de un día, creándolo si no existe.
 * Va dentro de una transacción para que dos llamadas seguidas no creen dos entrenos.
 */
export function asegurarEntreno(fecha) {
  return db.transaction('rw', db.workouts, async () => {
    const existente = await db.workouts.get({ date: fecha });
    if (existente) return existente.id;
    return db.workouts.add({ date: fecha, type: null, notes: '', createdAt: Date.now() });
  });
}

/** Entreno de un día, o null si no hay nada guardado. */
export async function cargarEntreno(fecha) {
  return (await db.workouts.get({ date: fecha })) ?? null;
}

/** Guarda el tipo del día. Con null se desmarca el día. */
export async function guardarTipo(fecha, tipo) {
  const id = await asegurarEntreno(fecha);
  await db.workouts.update(id, { type: tipo });
}

export async function guardarNotas(fecha, notas) {
  const id = await asegurarEntreno(fecha);
  await db.workouts.update(id, { notes: notas });
}

// ---------- Cabecera ----------

// Clave en la tabla settings donde se guarda la imagen elegida por el usuario
const CLAVE_CABECERA = 'gym.cabecera';

/** Imagen de cabecera personalizada (Blob) o undefined si se usa la original. */
export async function cargarCabecera() {
  return (await db.settings.get(CLAVE_CABECERA))?.value;
}

export const guardarCabecera = (blob) => db.settings.put({ key: CLAVE_CABECERA, value: blob });
export const restaurarCabecera = () => db.settings.delete(CLAVE_CABECERA);

// ---------- Calendario y racha ----------

/** Días entrenados: Map de 'YYYY-MM-DD' → tipo. Solo cuentan los días con tipo. */
export async function cargarDiasEntrenados() {
  const workouts = await db.workouts.toArray();
  return new Map(workouts.filter((w) => w.type).map((w) => [w.date, w.type]));
}

/**
 * Cuántas veces se ha hecho cada tipo.
 * "dias" es el Map de cargarDiasEntrenados; "prefijo" (p. ej. '2026-12') limita a un mes.
 * Devuelve la lista de TIPOS con un campo "veces".
 */
export function contarPorTipo(dias, prefijo = '') {
  const cuenta = Object.fromEntries(TIPOS.map((t) => [t.id, 0]));
  for (const [fecha, tipo] of dias) {
    if (fecha.startsWith(prefijo) && tipo in cuenta) cuenta[tipo]++;
  }
  return TIPOS.map((t) => ({ ...t, veces: cuenta[t.id] }));
}

/**
 * Semanas seguidas (de lunes a domingo) con al menos un entreno, hasta hoy.
 * Si esta semana aún no hay entreno, la racha sigue viva contando desde la anterior.
 * "dias" es una lista de claves 'YYYY-MM-DD'.
 */
export function calcularRacha(dias, hoy = new Date()) {
  const lunesDe = (fecha) => claveDia(startOfWeek(fecha, { weekStartsOn: 1 }));
  const semanas = new Set([...dias].map((d) => lunesDe(fechaDeClave(d))));

  let semana = startOfWeek(hoy, { weekStartsOn: 1 });
  if (!semanas.has(claveDia(semana))) semana = subWeeks(semana, 1);

  let racha = 0;
  while (semanas.has(claveDia(semana))) {
    racha++;
    semana = subWeeks(semana, 1);
  }
  return racha;
}

// ---------- Logros (para la animación "LUCK: 1%") ----------

const SEMANA = { weekStartsOn: 1 };
const LUNES_REFERENCIA = new Date(2000, 0, 3); // un lunes cualquiera, para numerar semanas

// Número de semana absoluto: semanas consecutivas tienen números consecutivos
const numeroSemana = (clave) =>
  differenceInCalendarWeeks(fechaDeClave(clave), LUNES_REFERENCIA, SEMANA);

/** La racha más larga de semanas seguidas con entreno en todo el historial. */
export function mejorRacha(dias) {
  const semanas = [...new Set([...dias].map(numeroSemana))].sort((a, b) => a - b);
  let mejor = 0;
  let actual = 0;
  semanas.forEach((s, i) => {
    actual = i > 0 && s === semanas[i - 1] + 1 ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
  });
  return mejor;
}

/** Hitos de entrenos totales: 10, 25, 50, 75, 100 y luego cada 50. */
export const esHito = (n) => [10, 25, 50, 75].includes(n) || (n >= 100 && n % 50 === 0);

/**
 * Compara los días entrenados antes y después de marcar "fecha" y devuelve
 * la lista de logros conseguidos (textos). Lista vacía = sin animación.
 * "antes" es una lista de claves 'YYYY-MM-DD' que no incluye "fecha".
 */
export function detectarLogros(antes, fecha) {
  const despues = [...antes, fecha];
  const logros = [];

  // 1. Hito de entrenos totales
  if (esHito(despues.length)) logros.push(`${despues.length} entrenos`);

  // 2. Semana con 4 días (se celebra al llegar al cuarto)
  const semana = numeroSemana(fecha);
  const diasSemana = despues.filter((d) => numeroSemana(d) === semana).length;
  if (diasSemana === 4) logros.push('Semana de 4 días');

  // 3. Nueva mejor racha (desde 2 semanas, para que no salte con el primer entreno)
  const nueva = mejorRacha(despues);
  if (nueva >= 2 && nueva > mejorRacha(antes)) logros.push(`Mejor racha: ${nueva} semanas`);

  return logros;
}
