// Lógica de datos del apartado Sistema (inspirado en Solo Leveling):
// misiones diarias, retos, experiencia (XP), nivel, rango, estadísticas y penalización.
// La XP no se guarda: se calcula a partir de lo hecho, así desmarcar algo resta lo que dio.
import { addDays, endOfWeek, format, isSunday, parseISO, startOfWeek, subDays } from 'date-fns';
import { db } from '../../db/db.js';
import { xpMarcas } from '../gym/marcas.js';

// ---------- Fechas ----------

const claveDia = (fecha) => format(fecha, 'yyyy-MM-dd');
export const claveHoy = (fecha = new Date()) => claveDia(fecha);
const claveAyer = () => claveDia(subDays(new Date(), 1));

// ---------- Números del Sistema (CLAUDE.md, sección 9.2) ----------

export const XP_MISION = 10; // cada misión diaria hecha
export const XP_MISION_SEMANAL = 30; // cada misión semanal hecha (el día que se hace)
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

/**
 * objetivo es un texto opcional que se muestra como meta, p. ej. "100" o "10km".
 * `cantidad` (opcional) la convierte en una misión con cantidad, como la de sueño:
 * { unidad, minimo, ampliacion (o null), paso }.
 */
export function crearMision(nombre, objetivo = '', cantidad = null, semanal = false) {
  return db.misiones.add({
    nombre: nombre.trim(),
    // Semanal: se hace una vez, el día que se quiera, entre el lunes y el domingo
    ...(semanal && { periodo: 'semana' }),
    objetivo: cantidad ? `${String(cantidad.minimo).replace('.', ',')}${cantidad.unidad}` : objetivo.trim(),
    ...(cantidad && { tipo: 'cantidad', ...cantidad }),
    // Una misión creada hoy cuenta desde hoy (no penaliza días anteriores)
    desde: claveHoy(),
    borradaEn: null,
    createdAt: Date.now(),
  });
}

/**
 * Cambia el nombre y el objetivo de una misión (no afecta a los días ya cumplidos).
 * En las de cantidad, `cantidad` trae el mínimo, la ampliación, la unidad y el paso.
 */
export const editarMision = (id, nombre, objetivo = '', cantidad = null) =>
  db.misiones.update(id, {
    nombre: nombre.trim(),
    objetivo: cantidad ? `${String(cantidad.minimo).replace('.', ',')}${cantidad.unidad}` : objetivo.trim(),
    ...cantidad,
  });

/**
 * Parámetros de una misión con cantidad (la de sueño o las que crea el usuario), o null:
 * { unidad, minimo (desde aquí cuenta como hecha), ampliacion (desde aquí da XP extra, o null),
 *   paso (lo que suman − y +), inicio (valor al pulsar por primera vez), max }.
 */
export function parametrosCantidad(m) {
  if (m?.tipo === 'sueno') return { unidad: 'h', minimo: SUENO_MIN, ampliacion: SUENO_BIEN, paso: 0.5, inicio: 7, max: 14 };
  if (m?.tipo !== 'cantidad') return null;
  const tope = m.ampliacion ?? m.minimo;
  return { unidad: m.unidad ?? '', minimo: m.minimo, ampliacion: m.ampliacion ?? null, paso: m.paso || 1, inicio: m.minimo, max: tope * 5 };
}

/**
 * Borrar es "archivar": la misión deja de contar desde hoy, pero se conserva
 * para que la XP y la racha de días pasados no cambien.
 */
export const borrarMision = (id) => db.misiones.update(id, { borradaEn: claveHoy() });

// Cantidad apuntada en una fila de "cumplidas" (las de sueño antiguas la guardan en `horas`)
const valorDe = (fila) => fila.valor ?? fila.horas ?? null;

/** Mapa id de misión → misión, para saber el mínimo de las de cantidad. */
async function mapaMisiones() {
  return new Map((await db.misiones.toArray()).map((m) => [m.id, m]));
}

// Una fila cuenta como hecha salvo que sea de una misión con cantidad y no llegue al mínimo
function cuenta(fila, porId) {
  const v = valorDe(fila);
  if (v == null) return true;
  const p = parametrosCantidad(porId.get(fila.misionId)) ?? parametrosCantidad({ tipo: 'sueno' });
  return v >= p.minimo;
}

/** Ids de las misiones hechas en un día. */
export async function cargarCumplidas(fecha) {
  const [filas, porId] = await Promise.all([db.cumplidas.where('fecha').equals(fecha).toArray(), mapaMisiones()]);
  return new Set(filas.filter((f) => cuenta(f, porId)).map((f) => f.misionId));
}

/** Cantidades apuntadas en un día: mapa id de misión → valor. */
export async function cargarCantidades(fecha) {
  const filas = await db.cumplidas.where('fecha').equals(fecha).toArray();
  return new Map(filas.filter((f) => valorDe(f) != null).map((f) => [f.misionId, valorDe(f)]));
}

/** Apunta (o borra, con null) la cantidad de un día en una misión con cantidad. */
export async function guardarCantidad(misionId, fecha, valor) {
  const existente = await db.cumplidas.get({ misionId, fecha });
  if (valor == null) {
    if (existente) await db.cumplidas.delete(existente.id);
  } else if (existente) {
    // `horas` era el nombre antiguo del valor en la de sueño: se pasa a `valor`
    await db.cumplidas.update(existente.id, { valor, horas: undefined });
  } else {
    await db.cumplidas.add({ misionId, fecha, valor, createdAt: Date.now() });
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
      // syncId fijo: si otro dispositivo también las crea, son las mismas
      { ...base, syncId: 'base:agua', nombre: 'Beber agua', objetivo: '2L', createdAt: ahora },
      // La de sueño no se marca con un toque: se apuntan las horas (tipo 'sueno')
      { ...base, syncId: 'base:dormir', nombre: 'Dormir', objetivo: '6,5h', tipo: 'sueno', createdAt: ahora + 1 },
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

// Misiones diarias que contaban en un día concreto (creadas antes o ese día y sin borrar todavía)
const misionesDelDia = (misiones, fecha) =>
  misiones.filter((m) => !esSemanal(m) && m.desde <= fecha && (!m.borradaEn || m.borradaEn > fecha));

// ---------- Misiones semanales ----------
// Se hacen una vez en la semana (de lunes a domingo), el día que se quiera. Cuentan para la
// racha el domingo: si al acabar la semana alguna no está hecha, ese domingo no es completo.

export const esSemanal = (m) => m?.periodo === 'semana';

/** Lunes y domingo ('YYYY-MM-DD') de la semana de una fecha. */
export function semanaDe(fecha) {
  const d = parseISO(fecha);
  return {
    lunes: claveDia(startOfWeek(d, { weekStartsOn: 1 })),
    domingo: claveDia(endOfWeek(d, { weekStartsOn: 1 })),
  };
}

// Semanales que cuentan en una semana: creadas como tarde ese domingo y sin borrar en ella
const semanalesDeSemana = (misiones, { domingo }) =>
  misiones.filter((m) => esSemanal(m) && m.desde <= domingo && (!m.borradaEn || m.borradaEn > domingo));

/** Misiones semanales hechas en la semana de una fecha: mapa id → día en que se hicieron. */
export async function cargarSemanalesHechas(fecha) {
  const { lunes, domingo } = semanaDe(fecha);
  const filas = await db.cumplidas.where('fecha').between(lunes, domingo, true, true).toArray();
  const semanales = new Set((await db.misiones.toArray()).filter(esSemanal).map((m) => m.id));
  return new Map(filas.filter((f) => semanales.has(f.misionId)).map((f) => [f.misionId, f.fecha]));
}

/** Marca una misión semanal hoy, o la desmarca si ya se hizo esta semana (el día que fuera). */
export async function alternarSemanal(misionId, fecha) {
  const { lunes, domingo } = semanaDe(fecha);
  const filas = await db.cumplidas.where('fecha').between(lunes, domingo, true, true).toArray();
  const hecha = filas.find((f) => f.misionId === misionId);
  if (hecha) await db.cumplidas.delete(hecha.id);
  else await db.cumplidas.add({ misionId, fecha, createdAt: Date.now() });
}

/**
 * ¿Está completo un día? Las diarias de ese día hechas y, si es domingo,
 * también todas las semanales de esa semana. `hechasDia(fecha)` da los ids hechos en un día.
 */
function completoDia(misiones, fecha, hechasDia) {
  const delDia = misionesDelDia(misiones, fecha);
  const hechas = hechasDia(fecha);
  const diariasOk = delDia.every((m) => hechas.has(m.id));
  if (!isSunday(parseISO(fecha))) return delDia.length > 0 && diariasOk;
  const semana = semanaDe(fecha);
  const semanales = semanalesDeSemana(misiones, semana);
  if (!delDia.length && !semanales.length) return false;
  let hechasSemana = new Set();
  for (let d = parseISO(semana.lunes); claveDia(d) <= semana.domingo; d = addDays(d, 1)) {
    hechasSemana = new Set([...hechasSemana, ...hechasDia(claveDia(d))]);
  }
  return diariasOk && semanales.every((m) => hechasSemana.has(m.id));
}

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
  const porId = new Map(misiones.map((m) => [m.id, m]));
  for (const c of cumplidas) {
    if (!ids.has(c.misionId) || !cuenta(c, porId)) continue;
    if (!porDia.has(c.fecha)) porDia.set(c.fecha, new Set());
    porDia.get(c.fecha).add(c.misionId);
    // Ampliación (dormir 8 h, o la que ponga el usuario en sus misiones): XP extra
    const p = parametrosCantidad(porId.get(c.misionId));
    if (p?.ampliacion != null && valorDe(c) >= p.ampliacion) {
      extraSueno.set(c.fecha, (extraSueno.get(c.fecha) ?? 0) + XP_SUENO_EXTRA);
    }
  }

  // ¿Se completaron todas las misiones que contaban ese día? (el domingo, también las semanales)
  const diaCompleto = (fecha) => completoDia(misiones, fecha, (f) => porDia.get(f) ?? new Set());

  // Recorre los días desde la primera misión hecha hasta hoy llevando la racha:
  // la XP de las misiones de cada día se multiplica según el día de racha en que cae
  const hoy = claveHoy();
  const fechas = [...porDia.keys()].sort();
  let xpMisiones = 0;
  let rachaPrevia = 0; // días completos seguidos hasta el día anterior
  let xpHoy = 0;
  let multHoy = 1;
  const dias = new Map(); // lo de cada día, para el resumen semanal: { xp, hechas, completo, racha }
  if (fechas.length) {
    for (let d = parseISO(fechas[0]); claveDia(d) <= hoy; d = addDays(d, 1)) {
      const fecha = claveDia(d);
      const completo = diaCompleto(fecha);
      const mult = multiplicador(rachaPrevia + 1);
      const hechas = [...(porDia.get(fecha) ?? [])];
      const semanales = hechas.filter((id) => esSemanal(porId.get(id))).length;
      const base =
        (hechas.length - semanales) * XP_MISION +
        semanales * XP_MISION_SEMANAL +
        (completo ? XP_DIA_COMPLETO : 0) +
        (extraSueno.get(fecha) ?? 0);
      const xp = Math.round(base * mult);
      xpMisiones += xp;
      if (fecha === hoy) {
        xpHoy = xp;
        multHoy = mult;
      }
      // Hoy, mientras no esté completo, la racha de ayer sigue viva
      dias.set(fecha, { xp, hechas: hechas.length, completo, racha: completo ? rachaPrevia + 1 : fecha === hoy ? rachaPrevia : 0 });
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
    dias,
  };
}

// ---------- Resumen semanal ----------

const CLAVE_RESUMEN = 'sistema.resumenVisto';

/** Lunes de la última semana cuyo resumen ya salió solo ('' si ninguno). */
export const cargarResumenVisto = async () => (await db.settings.get(CLAVE_RESUMEN))?.value ?? '';
export const guardarResumenVisto = (lunes) => db.settings.put({ key: CLAVE_RESUMEN, value: lunes });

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

  // Desde el lunes de esa semana, para saber qué semanales se hicieron antes del domingo
  const cumplidas = await db.cumplidas.where('fecha').between(semanaDe(desde).lunes, ayer, true, true).toArray();
  const porId = new Map(misiones.map((m) => [m.id, m]));
  const hechasDia = (fecha) =>
    new Set(cumplidas.filter((c) => c.fecha === fecha && cuenta(c, porId)).map((c) => c.misionId));
  const fallados = [];
  for (let d = parseISO(desde); claveDia(d) <= ayer; d = addDays(d, 1)) {
    const fecha = claveDia(d);
    // Días sin nada que hacer (ni diarias, ni semanales que acaben ese domingo) no cuentan
    const semanales = isSunday(d) ? semanalesDeSemana(misiones, semanaDe(fecha)) : [];
    if (!misionesDelDia(misiones, fecha).length && !semanales.length) continue;
    if (!completoDia(misiones, fecha, hechasDia)) fallados.push(fecha);
  }
  return fallados;
}

/** Marca como vistos los fallos hasta ayer: la ventana no vuelve a salir por ellos. */
export const aceptarPenalizacion = () => db.settings.put({ key: CLAVE_PENALIZACION, value: claveAyer() });
