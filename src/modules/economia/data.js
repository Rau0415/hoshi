// Lógica del apartado Economía: gastos del mes, presupuesto, gráfica por categoría
// y suscripciones (que cuentan en el gasto del mes al llegar su día de cobro).
import { addMonths, addYears, format, getDaysInMonth, parseISO, startOfMonth, subMonths } from 'date-fns';
import { db } from '../../db/db.js';
import suscripcionesIniciales from './suscripcionesIniciales.json';

// ---------- Formato ----------

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export const formatoEuros = (n) => euros.format(n);

/** Convierte lo que escribe el usuario ("12,50" o "12.5") en número, o null si no vale. */
export function leerImporte(texto) {
  const n = Number(String(texto).trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

const clave = (fecha) => format(fecha, 'yyyy-MM-dd');
export const claveMes = (fecha) => format(fecha, 'yyyy-MM');

// ---------- Categorías ----------

export const CATEGORIAS = [
  { id: 'comida', nombre: 'Comida', icono: '🍔', color: '#f2a65a' },
  { id: 'super', nombre: 'Súper', icono: '🛒', color: '#7bd389' },
  { id: 'transporte', nombre: 'Transporte', icono: '🚌', color: '#5ec8f0' },
  { id: 'ocio', nombre: 'Ocio', icono: '🎮', color: '#b28dff' },
  { id: 'ropa', nombre: 'Ropa', icono: '👕', color: '#ff8fb1' },
  { id: 'casa', nombre: 'Casa', icono: '🏠', color: '#f2c14e' },
  { id: 'salud', nombre: 'Salud', icono: '💊', color: '#6fd6c5' },
  { id: 'otros', nombre: 'Otros', icono: '📦', color: '#9aa5b1' },
];
// Categoría "virtual" para los cobros de suscripciones (no se elige al apuntar un gasto)
export const SUSCRIPCIONES = { id: 'suscripciones', nombre: 'Suscripciones', icono: '🔁', color: '#4f8cff' };
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id) ?? (id === SUSCRIPCIONES.id ? SUSCRIPCIONES : CATEGORIAS.at(-1));

// ---------- Gastos ----------

export const anadirGasto = (importe, categoriaId, fecha, nota = '') =>
  db.gastos.add({ importe, categoria: categoriaId, fecha, nota: nota.trim(), createdAt: Date.now() });

export const borrarGasto = (id) => db.gastos.delete(id);

/** Gastos de un mes ('YYYY-MM'), los más recientes primero. */
export async function cargarGastos(mes) {
  const lista = await db.gastos.where('fecha').startsWith(mes).toArray();
  return lista.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.createdAt - a.createdAt);
}

// ---------- Presupuesto ----------

const CLAVE_PRESUPUESTO = 'economia.presupuesto';
export const cargarPresupuesto = async () => (await db.settings.get(CLAVE_PRESUPUESTO))?.value ?? null;
export const guardarPresupuesto = (euros) => db.settings.put({ key: CLAVE_PRESUPUESTO, value: euros });

// ---------- Suscripciones ----------

/** Día de cobro dentro de un mes (si el mes es más corto, el último día). */
const diaEnMes = (dia, anio, mes0) => Math.min(dia, getDaysInMonth(new Date(anio, mes0, 1)));

/**
 * Crea una suscripción a partir de la fecha de su próximo cobro (la que conoce el usuario).
 * Desde ese cobro cuenta en el gasto del mes.
 */
export function anadirSuscripcion(nombre, importe, periodo, proximoCobro, syncId) {
  const f = parseISO(proximoCobro);
  return db.suscripciones.add({
    ...(syncId && { syncId }), // solo en las iniciales: el mismo en todos los dispositivos
    nombre: nombre.trim(),
    importe,
    periodo, // 'mes' | 'anio'
    dia: f.getDate(),
    mes: f.getMonth() + 1,
    desde: proximoCobro,
    createdAt: Date.now(),
  });
}

export const borrarSuscripcion = (id) => db.suscripciones.delete(id);

/**
 * Añade las suscripciones del usuario (suscripcionesIniciales.json) la primera vez que se
 * abre el apartado. La marca 'economia.suscripcionesIniciales' en settings evita repetirlo
 * (así, si borra alguna, no vuelve a aparecer). Se salta las que ya existan con el mismo nombre.
 */
export async function cargarSuscripcionesIniciales() {
  await corregirCrunchyroll();
  if (await db.settings.get('economia.suscripcionesIniciales')) return;
  await db.transaction('rw', db.suscripciones, db.settings, async () => {
    if (await db.settings.get('economia.suscripcionesIniciales')) return;
    const nombres = new Set((await db.suscripciones.toArray()).map((s) => s.nombre.toLowerCase()));
    for (const s of suscripcionesIniciales) {
      if (nombres.has(s.nombre.toLowerCase())) continue;
      await anadirSuscripcion(s.nombre, s.importe, s.periodo, s.proximoCobro, `suscripcion:${s.nombre.toLowerCase()}`);
    }
    await db.settings.put({ key: 'economia.suscripcionesIniciales', value: true });
  });
}

/**
 * Arreglo de una sola vez: Crunchyroll se cargó con su primer cobro el 15 de enero, pero
 * el usuario también lo pagó el 15 de diciembre. Solo toca la que se cargó así.
 */
async function corregirCrunchyroll() {
  if (await db.settings.get('economia.ajusteCrunchyroll')) return;
  const s = await db.suscripciones.filter((x) => /crunchyroll/i.test(x.nombre) && x.desde === '2027-01-15').first();
  if (s) await db.suscripciones.update(s.id, { desde: '2026-12-15', dia: 15, mes: 12 });
  await db.settings.put({ key: 'economia.ajusteCrunchyroll', value: true });
}

export async function cargarSuscripciones() {
  const lista = await db.suscripciones.toArray();
  return lista.sort((a, b) => proximoCobro(a).localeCompare(proximoCobro(b)));
}

/** Fecha ('YYYY-MM-DD') del próximo cobro a partir de hoy (incluido). */
export function proximoCobro(s, hoy = new Date()) {
  const hoyClave = clave(hoy);
  let f;
  if (s.periodo === 'anio') {
    f = new Date(hoy.getFullYear(), s.mes - 1, diaEnMes(s.dia, hoy.getFullYear(), s.mes - 1));
    if (clave(f) < hoyClave) f = addYears(f, 1);
  } else {
    f = new Date(hoy.getFullYear(), hoy.getMonth(), diaEnMes(s.dia, hoy.getFullYear(), hoy.getMonth()));
    if (clave(f) < hoyClave) {
      const sig = addMonths(startOfMonth(hoy), 1);
      f = new Date(sig.getFullYear(), sig.getMonth(), diaEnMes(s.dia, sig.getFullYear(), sig.getMonth()));
    }
  }
  const resultado = clave(f);
  return resultado < s.desde ? s.desde : resultado;
}

/** Cuánto cuesta al mes (las anuales, repartidas en 12). */
export const costeMensual = (s) => (s.periodo === 'anio' ? s.importe / 12 : s.importe);

/**
 * Cobros de suscripciones de un mes ('YYYY-MM') hasta una fecha (incluida):
 * en el mes actual, solo los que ya han llegado.
 */
export function cobrosDelMes(suscripciones, mes, hasta) {
  const [anio, m] = mes.split('-').map(Number);
  const cobros = [];
  for (const s of suscripciones) {
    if (s.periodo === 'anio' && s.mes !== m) continue;
    const fecha = clave(new Date(anio, m - 1, diaEnMes(s.dia, anio, m - 1)));
    if (fecha >= s.desde && fecha <= hasta) {
      cobros.push({ id: `s${s.id}-${fecha}`, importe: s.importe, categoria: SUSCRIPCIONES.id, fecha, nota: s.nombre, suscripcion: true });
    }
  }
  return cobros;
}

// ---------- Resumen del mes ----------

/**
 * Todo lo que muestra la pantalla de Gastos para un mes: los movimientos (gastos +
 * cobros de suscripciones), el total, el reparto por categoría y los totales de
 * los 6 meses anteriores para comparar.
 */
export async function cargarMes(mes) {
  const hoy = clave(new Date());
  const finMes = clave(new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) , 0));
  const hasta = finMes < hoy ? finMes : hoy;
  const [gastos, suscripciones, presupuesto] = await Promise.all([
    cargarGastos(mes),
    db.suscripciones.toArray(),
    cargarPresupuesto(),
  ]);

  const movimientos = [...gastos, ...cobrosDelMes(suscripciones, mes, hasta)].sort(
    (a, b) => b.fecha.localeCompare(a.fecha) || (b.createdAt ?? 0) - (a.createdAt ?? 0)
  );
  // A céntimos: al sumar decimales queda un resto minúsculo que ya superaría un presupuesto justo
  const total = Math.round(movimientos.reduce((s, g) => s + g.importe, 0) * 100) / 100;

  // Reparto por categoría, de mayor a menor
  const porCategoria = new Map();
  for (const g of movimientos) porCategoria.set(g.categoria, (porCategoria.get(g.categoria) ?? 0) + g.importe);
  const reparto = [...porCategoria.entries()]
    .map(([id, importe]) => ({ ...categoria(id), importe }))
    .sort((a, b) => b.importe - a.importe);

  // Comparación: total de este mes y de los 5 anteriores
  const historial = [];
  const base = parseISO(`${mes}-01`);
  for (let i = 5; i >= 0; i--) {
    const m = claveMes(subMonths(base, i));
    if (m === mes) {
      historial.push({ mes: m, total });
      continue;
    }
    const finM = clave(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0));
    const delMes = await cargarGastos(m);
    const totalM =
      delMes.reduce((s, g) => s + g.importe, 0) +
      cobrosDelMes(suscripciones, m, finM < hoy ? finM : hoy).reduce((s, g) => s + g.importe, 0);
    historial.push({ mes: m, total: totalM });
  }

  return { movimientos, total, reparto, historial, presupuesto };
}
