// Marcas personales del Gym: un ejercicio clave por músculo, con un objetivo a largo plazo.
// El rango del músculo (E → S, como en el Sistema) sale del porcentaje del objetivo que marca
// la ÚLTIMA marca apuntada (la fuerza actual): si se apunta menos que antes, el rango baja.
// La mejor marca (récord) se guarda aparte y solo sirve para los récords.
import { db } from '../../db/db.js';

// ---------- Ejercicios clave ----------

// muscles: nombres de la librería react-body-highlighter (sin repetir entre ejercicios,
// para que cada músculo tome el rango de un solo ejercicio)
export const EJERCICIOS = [
  {
    id: 'press-banca',
    nombre: 'Press banca',
    zona: 'Pecho',
    unidad: 'kg',
    objetivo: 100,
    muscles: ['chest', 'front-deltoids'],
  },
  {
    id: 'dominadas',
    nombre: 'Dominadas',
    zona: 'Espalda',
    unidad: 'reps',
    objetivo: 20,
    muscles: ['upper-back', 'trapezius', 'back-deltoids'],
  },
  {
    id: 'curl',
    nombre: 'Curl con mancuerna',
    zona: 'Bíceps',
    unidad: 'kg',
    objetivo: 25, // por mano
    muscles: ['biceps', 'forearm'],
  },
  {
    id: 'pushdown',
    nombre: 'Cable pushdown',
    zona: 'Tríceps',
    unidad: 'kg',
    objetivo: 60,
    muscles: ['triceps'],
  },
  {
    id: 'hack-squat',
    nombre: 'Hack squat',
    zona: 'Pierna',
    unidad: 'kg',
    objetivo: 180, // discos, sin contar el carro
    muscles: ['quadriceps', 'gluteal', 'hamstring', 'adductor', 'abductors', 'calves'],
  },
  {
    id: 'abdominales',
    nombre: 'Abdominales',
    zona: 'Abdomen',
    unidad: 'reps',
    objetivo: 100,
    muscles: ['abs', 'obliques'],
  },
];

export const ejercicioPorId = (id) => EJERCICIOS.find((e) => e.id === id);

/** Texto de un valor con su unidad: "62,5 kg" o "12 reps". */
export const textoValor = (valor, unidad) =>
  `${String(valor).replace('.', ',')} ${unidad}`;

// ---------- Rangos ----------

// Mismos rangos y colores que el Sistema. "desde" = porcentaje del objetivo
export const RANGOS = [
  { id: 'e', nombre: 'E', desde: 0, color: '#b7c3d0' },
  { id: 'd', nombre: 'D', desde: 30, color: '#7fe0a0' },
  { id: 'c', nombre: 'C', desde: 50, color: '#7fd0ff' },
  { id: 'b', nombre: 'B', desde: 65, color: '#b59bff' },
  { id: 'a', nombre: 'A', desde: 80, color: '#ff8a8a' },
  { id: 's', nombre: 'S', desde: 100, color: '#ffd66b' },
];

/** Índice del rango (0 = E … 5 = S) según el porcentaje del objetivo; -1 sin marca. */
export function indiceRango(mejor, objetivo) {
  if (mejor == null) return -1;
  const pct = (mejor / objetivo) * 100;
  let i = 0;
  RANGOS.forEach((r, j) => {
    if (pct >= r.desde) i = j;
  });
  return i;
}

// ---------- Objetivos (editables) ----------

const CLAVE_OBJETIVOS = 'gym.objetivos';

async function cargarObjetivosGuardados() {
  return (await db.settings.get(CLAVE_OBJETIVOS))?.value ?? {};
}

export async function guardarObjetivo(id, valor) {
  const actuales = await cargarObjetivosGuardados();
  await db.settings.put({ key: CLAVE_OBJETIVOS, value: { ...actuales, [id]: valor } });
}

// ---------- Marcas ----------

// Orden cronológico (por fecha y, el mismo día, por orden de apuntado)
const cronologico = (a, b) => a.fecha.localeCompare(b.fecha) || a.createdAt - b.createdAt;

/** Cuántas veces se batió la marca anterior (la primera marca no cuenta como récord). */
function contarRecords(marcas) {
  let mejor = null;
  let records = 0;
  for (const m of [...marcas].sort(cronologico)) {
    if (mejor !== null && m.valor > mejor) records++;
    if (mejor === null || m.valor > mejor) mejor = m.valor;
  }
  return records;
}

/**
 * Estado de cada ejercicio clave: objetivo, marca actual (la última), mejor marca,
 * porcentaje y rango (de la actual), récords batidos e historial (de más reciente a más antigua).
 * Con `hasta` ('YYYY-MM-DD') se ignoran las marcas posteriores a ese día.
 */
export async function cargarEjercicios(hasta) {
  const [marcas, objetivos] = await Promise.all([db.marcas.toArray(), cargarObjetivosGuardados()]);
  return EJERCICIOS.map((e) => {
    const propias = marcas.filter((m) => m.ejercicio === e.id && (!hasta || m.fecha <= hasta));
    const objetivo = objetivos[e.id] ?? e.objetivo;
    const historial = [...propias].sort(cronologico).reverse();
    const actual = historial.length ? historial[0].valor : null;
    const mejor = propias.length ? Math.max(...propias.map((m) => m.valor)) : null;
    return {
      ...e,
      objetivo,
      actual,
      mejor,
      porcentaje: actual == null ? 0 : Math.min(100, Math.round((actual / objetivo) * 100)),
      rango: indiceRango(actual, objetivo),
      records: contarRecords(propias),
      historial,
    };
  });
}

/**
 * Apunta una marca. Devuelve lo que ha pasado, para las animaciones:
 *   { record: true si supera la mejor marca anterior, rangoAntes, rangoDespues }
 * (el rango puede no cambiar si la marca es de una fecha anterior a la última)
 */
export async function guardarMarca(ejercicio, valor, fecha) {
  const buscar = async () => (await cargarEjercicios()).find((e) => e.id === ejercicio);
  const antes = await buscar();
  await db.marcas.add({ ejercicio, valor, fecha, createdAt: Date.now() });
  const despues = await buscar();
  return {
    record: antes.mejor !== null && valor > antes.mejor,
    rangoAntes: antes.rango,
    rangoDespues: despues.rango,
  };
}

export const borrarMarca = (id) => db.marcas.delete(id);

// ---------- XP para el Sistema ----------

export const XP_RECORD = 25; // cada vez que se bate una marca
export const XP_RANGO = 100; // por cada rango actual de un músculo (D = 100 … S = 500)

/** XP que dan las marcas: récords batidos y rango actual de cada músculo (si baja, resta). `hasta`: las que daban ese día. */
export async function xpMarcas(hasta) {
  const ejercicios = await cargarEjercicios(hasta);
  return ejercicios.reduce((s, e) => s + e.records * XP_RECORD + Math.max(0, e.rango) * XP_RANGO, 0);
}
