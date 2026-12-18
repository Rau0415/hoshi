// Lógica de datos del apartado Sistema (inspirado en Solo Leveling):
// misiones diarias, retos, experiencia (XP), nivel, rango, estadísticas y penalización.
// La XP no se guarda: se calcula a partir de lo hecho, así desmarcar algo resta lo que dio.
import { addDays, format, parseISO, subDays } from 'date-fns';
import { db } from '../../db/db.js';
import { xpMarcas } from '../gym/marcas.js';

// ---------- Fechas ----------

const claveDia = (fecha) => format(fecha, 'yyyy-MM-dd');
export const claveHoy = () => claveDia(new Date());
const claveAyer = () => claveDia(subDays(new Date(), 1));

// ---------- Números del Sistema (CLAUDE.md, sección 9.2) ----------

export const XP_MISION = 10; // cada misión diaria hecha
export const XP_DIA_COMPLETO = 20; // bonus por completar todas las del día
// Racha de días con todas las misiones hechas: la XP de las misiones se multiplica
// +10 % por cada día seguido (día 1 ×1, día 2 ×1,1 … día 11 en adelante ×2)
export const multiplicador = (diaDeRacha) => Math.min(2, 1 + 0.1 * Math.max(0, diaDeRacha - 1));
export const XP_GYM = 30; // cada día con tipo marcado en Gym
// Misión de sueño: se apuntan las horas dormidas
export const SUENO_MIN = 6.5; // desde aquí cuenta como hecha (no rompe la racha)
export const SUENO_BIEN = 8; // desde aquí da XP extra
export const XP_SUENO_EXTRA = 10;
// Las marcas personales del Gym también dan XP (récords y rangos): ver gym/marcas.js
export const PUNTOS_POR_NIVEL = 3;
const STAT_BASE = 10;

/** Rangos de dificultad de un reto, con la XP que dan. */
export const RANGOS_RETO = [
  { id: 'e', nombre: 'E', xp: 50 },
  { id: 'd', nombre: 'D', xp: 100 },
  { id: 'c', nombre: 'C', xp: 200 },
  { id: 'b', nombre: 'B', xp: 400 },
  { id: 'a', nombre: 'A', xp: 700 },
  { id: 's', nombre: 'S', xp: 1000 },
];
export const xpReto = (rango) => RANGOS_RETO.find((r) => r.id === rango)?.xp ?? 0;

/** Rango de cazador según el nivel. */
const RANGOS_CAZADOR = [
  { rango: 'S', desde: 75 },
  { rango: 'A', desde: 50 },
  { rango: 'B', desde: 35 },
  { rango: 'C', desde: 20 },
  { rango: 'D', desde: 10 },
  { rango: 'E', desde: 1 },
];
export const rangoDeNivel = (nivel) => RANGOS_CAZADOR.find((r) => nivel >= r.desde).rango;

/** XP necesaria para pasar del nivel n al n+1. */
export const xpParaSubir = (n) => 100 + 20 * (n - 1);

/** Convierte la XP total en nivel y progreso dentro del nivel. */
export function nivelDeXp(xpTotal) {
  let nivel = 1;
  let resto = xpTotal;
  while (resto >= xpParaSubir(nivel)) {
    resto -= xpParaSubir(nivel);
    nivel++;
  }
  return { nivel, xpNivel: resto, xpSiguiente: xpParaSubir(nivel) };
}

/** Las cinco estadísticas del cazador. */
export const STATS = [
  { id: 'fuerza', nombre: 'Fuerza', corto: 'FUE' },
  { id: 'agilidad', nombre: 'Agilidad', corto: 'AGI' },
  { id: 'inteligencia', nombre: 'Inteligencia', corto: 'INT' },
  { id: 'vitalidad', nombre: 'Vitalidad', corto: 'VIT' },
  { id: 'percepcion', nombre: 'Percepción', corto: 'PER' },
];

// ---------- Misiones diarias ----------

/** Misiones diarias vigentes (sin borrar), en orden de creación. */
export async function cargarMisiones() {
  const todas = await db.misiones.orderBy('createdAt').toArray();
  return todas.filter((m) => !m.borradaEn);
}

/** objetivo es un texto opcional que se muestra como meta, p. ej. "100" o "10km". */
export function crearMision(nombre, objetivo = '') {
  return db.misiones.add({
    nombre: nombre.trim(),
    objetivo: objetivo.trim(),
    // Una misión creada hoy cuenta desde hoy (no penaliza días anteriores)
    desde: claveHoy(),
    borradaEn: null,
    createdAt: Date.now(),
  });
}

/** Cambia el nombre y el objetivo de una misión (no afecta a los días ya cumplidos). */
export const editarMision = (id, nombre, objetivo = '') =>
  db.misiones.update(id, { nombre: nombre.trim(), objetivo: objetivo.trim() });

/**
 * Borrar es "archivar": la misión deja de contar desde hoy, pero se conserva
 * para que la XP y la racha de días pasados no cambien.
 */
export const borrarMision = (id) => db.misiones.update(id, { borradaEn: claveHoy() });

// Una fila de "cumplidas" cuenta como hecha salvo que sea de sueño con menos horas de las mínimas
const cuenta = (fila) => fila.horas == null || fila.horas >= SUENO_MIN;

/** Ids de las misiones hechas en un día. */
export async function cargarCumplidas(fecha) {
  const filas = await db.cumplidas.where('fecha').equals(fecha).toArray();
  return new Set(filas.filter(cuenta).map((f) => f.misionId));
}

/** Horas dormidas apuntadas en un día para la misión de sueño (o null). */
export async function cargarHorasSueno(misionId, fecha) {
  return (await db.cumplidas.get({ misionId, fecha }))?.horas ?? null;
}

/** Apunta (o borra, con null) las horas dormidas de un día. */
export async function guardarHorasSueno(misionId, fecha, horas) {
  const existente = await db.cumplidas.get({ misionId, fecha });
  if (horas == null) {
    if (existente) await db.cumplidas.delete(existente.id);
  } else if (existente) {
    await db.cumplidas.update(existente.id, { horas });
  } else {
    await db.cumplidas.add({ misionId, fecha, horas, createdAt: Date.now() });
  }
}

// ---------- Misiones de agua y sueño ----------

const CLAVE_MISIONES_BASE = 'sistema.misionesBase';

/** Crea una sola vez las misiones de agua y sueño (decisión del usuario, Fase 9). */
export async function crearMisionesBase() {
  await db.transaction('rw', db.misiones, db.settings, async () => {
    if (await db.settings.get(CLAVE_MISIONES_BASE)) return;
    const ahora = Date.now();
    const base = { desde: claveHoy(), borradaEn: null };
    await db.misiones.bulkAdd([
      { ...base, nombre: 'Beber agua', objetivo: '2L', createdAt: ahora },
      // La de sueño no se marca con un toque: se apuntan las horas (tipo 'sueno')
      { ...base, nombre: 'Dormir', objetivo: '6,5h', tipo: 'sueno', createdAt: ahora + 1 },
    ]);
    await db.settings.put({ key: CLAVE_MISIONES_BASE, value: true });
  });
}

/** Marca o desmarca una misión en un día. */
export async function alternarMision(misionId, fecha) {
  const existente = await db.cumplidas.get({ misionId, fecha });
  if (existente) await db.cumplidas.delete(existente.id);
  else await db.cumplidas.add({ misionId, fecha, createdAt: Date.now() });
}

// Misiones que contaban en un día concreto (creadas antes o ese día y sin borrar todavía)
const misionesDelDia = (misiones, fecha) =>
  misiones.filter((m) => m.desde <= fecha && (!m.borradaEn || m.borradaEn > fecha));

// ---------- Retos ----------

export async function cargarRetos() {
  return db.retos.orderBy('createdAt').reverse().toArray();
}

export const crearReto = (nombre, rango) =>
  db.retos.add({ nombre: nombre.trim(), rango, completadoEn: null, createdAt: Date.now() });

export const alternarReto = async (reto) =>
  db.retos.update(reto.id, { completadoEn: reto.completadoEn ? null : Date.now() });

export const borrarReto = (id) => db.retos.delete(id);

// ---------- Estadísticas ----------

const CLAVE_STATS = 'sistema.stats';
// Orden en que se repartieron los puntos (lista de ids): al bajar de nivel
// se retiran primero los últimos puntos repartidos
const CLAVE_ORDEN = 'sistema.statsOrden';

async function cargarAsignados() {
  return (await db.settings.get(CLAVE_STATS))?.value ?? {};
}

async function cargarOrden(asignados) {
  const orden = (await db.settings.get(CLAVE_ORDEN))?.value;
  if (orden) return orden;
  // Puntos repartidos antes de guardar el orden: se reconstruye en el orden de STATS
  return STATS.flatMap((s) => Array(asignados[s.id] ?? 0).fill(s.id));
}

/** Suma un punto a una estadística (si quedan puntos libres). */
export async function subirStat(id, puntosLibres) {
  if (puntosLibres <= 0) return;
  const asignados = await cargarAsignados();
  const orden = await cargarOrden(asignados);
  await db.settings.bulkPut([
    { key: CLAVE_STATS, value: { ...asignados, [id]: (asignados[id] ?? 0) + 1 } },
    { key: CLAVE_ORDEN, value: [...orden, id] },
  ]);
}

/**
 * Tras bajar de nivel: retira los últimos puntos repartidos que ya no corresponden.
 * Devuelve cuántos se han quitado de cada estadística, p. ej. { fuerza: 2 }.
 */
export async function ajustarStats(nivel) {
  const asignados = { ...(await cargarAsignados()) };
  const orden = [...(await cargarOrden(asignados))];
  const permitidos = (nivel - 1) * PUNTOS_POR_NIVEL;
  const quitados = {};
  while (orden.length > permitidos) {
    const id = orden.pop();
    asignados[id] = Math.max(0, (asignados[id] ?? 0) - 1);
    quitados[id] = (quitados[id] ?? 0) + 1;
  }
  if (Object.keys(quitados).length) {
    await db.settings.bulkPut([
      { key: CLAVE_STATS, value: asignados },
      { key: CLAVE_ORDEN, value: orden },
    ]);
  }
  return quitados;
}

// ---------- Estado completo del cazador ----------

/**
 * Calcula todo lo que muestra la pantalla principal:
 * XP total y su desglose, nivel, rango, estadísticas, puntos libres y racha.
 */
export async function cargarEstado() {
  const [misiones, cumplidas, retos, workouts, asignados, xpDeMarcas] = await Promise.all([
    db.misiones.toArray(),
    db.cumplidas.toArray(),
    db.retos.toArray(),
    db.workouts.toArray(),
    cargarAsignados(),
    xpMarcas(),
  ]);

  // Misiones hechas agrupadas por día (solo de misiones que existen)
  const ids = new Set(misiones.map((m) => m.id));
  const porDia = new Map();
  const extraSueno = new Map(); // XP extra por haber dormido bien, por día
  for (const c of cumplidas) {
    if (!ids.has(c.misionId) || !cuenta(c)) continue;
    if (!porDia.has(c.fecha)) porDia.set(c.fecha, new Set());
    porDia.get(c.fecha).add(c.misionId);
    if (c.horas >= SUENO_BIEN) extraSueno.set(c.fecha, (extraSueno.get(c.fecha) ?? 0) + XP_SUENO_EXTRA);
  }

  // ¿Se completaron todas las misiones que contaban ese día?
  const diaCompleto = (fecha) => {
    const delDia = misionesDelDia(misiones, fecha);
    const hechas = porDia.get(fecha) ?? new Set();
    return delDia.length > 0 && delDia.every((m) => hechas.has(m.id));
  };

  // Recorre los días desde la primera misión hecha hasta hoy llevando la racha:
  // la XP de las misiones de cada día se multiplica según el día de racha en que cae
  const hoy = claveHoy();
  const fechas = [...porDia.keys()].sort();
  let xpMisiones = 0;
  let rachaPrevia = 0; // días completos seguidos hasta el día anterior
  let xpHoy = 0;
  let multHoy = 1;
  if (fechas.length) {
    for (let d = parseISO(fechas[0]); claveDia(d) <= hoy; d = addDays(d, 1)) {
      const fecha = claveDia(d);
      const completo = diaCompleto(fecha);
      const mult = multiplicador(rachaPrevia + 1);
      const base =
        (porDia.get(fecha)?.size ?? 0) * XP_MISION + (completo ? XP_DIA_COMPLETO : 0) + (extraSueno.get(fecha) ?? 0);
      const xp = Math.round(base * mult);
      xpMisiones += xp;
      if (fecha === hoy) {
        xpHoy = xp;
        multHoy = mult;
      }
      rachaPrevia = completo ? rachaPrevia + 1 : 0;
    }
  }
  const xpGym = workouts.filter((w) => w.type).length * XP_GYM + xpDeMarcas;
  const xpRetos = retos.filter((r) => r.completadoEn).reduce((s, r) => s + xpReto(r.rango), 0);
  const xpTotal = xpMisiones + xpGym + xpRetos;

  const { nivel, xpNivel, xpSiguiente } = nivelDeXp(xpTotal);
  const gastados = Object.values(asignados).reduce((s, n) => s + n, 0);
  const stats = STATS.map((s) => ({ ...s, valor: STAT_BASE + (asignados[s.id] ?? 0) }));

  // Racha: días completos seguidos hasta ayer (y hoy, si ya está completo)
  let racha = 0;
  let dia = diaCompleto(claveHoy()) ? new Date() : subDays(new Date(), 1);
  while (diaCompleto(claveDia(dia))) {
    racha++;
    dia = subDays(dia, 1);
  }

  return {
    xpTotal,
    desglose: { misiones: xpMisiones, gym: xpGym, retos: xpRetos },
    nivel,
    xpNivel,
    xpSiguiente,
    rango: rangoDeNivel(nivel),
    stats,
    puntosLibres: Math.max(0, (nivel - 1) * PUNTOS_POR_NIVEL - gastados),
    racha,
    // Multiplicador que se aplica hoy (sigue vivo aunque hoy aún no esté completo)
    multiplicadorHoy: multHoy,
    xpHoy,
  };
}

// ---------- Avisos: subida de nivel y penalización ----------

const CLAVE_NIVEL_VISTO = 'sistema.nivelVisto';
const CLAVE_PENALIZACION = 'sistema.ultimaPenalizacion';

/**
 * Nivel que el usuario ya ha visto. La primera vez se guarda el actual
 * sin avisar (para no celebrar de golpe los entrenos que ya había).
 */
export async function cargarNivelVisto(nivelActual) {
  const visto = (await db.settings.get(CLAVE_NIVEL_VISTO))?.value;
  if (visto === undefined) {
    await db.settings.put({ key: CLAVE_NIVEL_VISTO, value: nivelActual });
    return nivelActual;
  }
  return visto;
}

export const guardarNivelVisto = (nivel) => db.settings.put({ key: CLAVE_NIVEL_VISTO, value: nivel });

/**
 * Días sin revisar (desde la última penalización vista hasta ayer) en los que
 * no se completaron todas las misiones. Se miran como mucho los últimos 30 días.
 */
export async function diasFallados() {
  const misiones = await db.misiones.toArray();
  if (!misiones.length) return [];

  const ayer = claveAyer();
  const revisado = (await db.settings.get(CLAVE_PENALIZACION))?.value;
  const primera = misiones.reduce((min, m) => (m.desde < min ? m.desde : min), ayer);
  let desde = claveDia(subDays(new Date(), 30));
  if (primera > desde) desde = primera;
  if (revisado && revisado >= desde) desde = claveDia(addDays(parseISO(revisado), 1));

  const cumplidas = await db.cumplidas.where('fecha').between(desde, ayer, true, true).toArray();
  const fallados = [];
  for (let d = parseISO(desde); claveDia(d) <= ayer; d = addDays(d, 1)) {
    const fecha = claveDia(d);
    const delDia = misionesDelDia(misiones, fecha);
    if (!delDia.length) continue;
    const hechas = new Set(cumplidas.filter((c) => c.fecha === fecha && cuenta(c)).map((c) => c.misionId));
    if (!delDia.every((m) => hechas.has(m.id))) fallados.push(fecha);
  }
  return fallados;
}

/** Marca como vistos los fallos hasta ayer: la ventana no vuelve a salir por ellos. */
export const aceptarPenalizacion = () => db.settings.put({ key: CLAVE_PENALIZACION, value: claveAyer() });
