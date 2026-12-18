// Lógica del Calendario: junta en un solo sitio los cumpleaños y eventos del usuario,
// las renovaciones de suscripciones (Economía), los próximos episodios de anime y,
// de forma sutil, los días entrenados en el Gym.
import { addDays, differenceInCalendarDays, format, getDaysInMonth, parseISO } from 'date-fns';
import { db } from '../../db/db.js';
import { cobrosDelMes, formatoEuros } from '../economia/data.js';

const clave = (fecha) => format(fecha, 'yyyy-MM-dd');
export const claveHoy = () => clave(new Date());

// Tipos de fecha, con su color (los usa la vista de mes y la lista)
export const TIPOS = {
  cumple: { nombre: 'Cumpleaños', icono: '🎂', color: '#f0b8d0' },
  evento: { nombre: 'Evento', icono: '📌', color: '#c9b6ff' },
  renovacion: { nombre: 'Renovación', icono: '🔁', color: '#8fd8f5' },
  estreno: { nombre: 'Estreno', icono: '📺', color: '#e8c77a' },
};

// ---------- Guardar y borrar ----------

/** Cumpleaños: el día y el mes salen de `fecha` ('YYYY-MM-DD'); `anio` de nacimiento o null. */
export function anadirCumple(nombre, fecha, anio) {
  const f = parseISO(fecha);
  return db.fechas.add({
    tipo: 'cumple',
    nombre: nombre.trim(),
    dia: f.getDate(),
    mes: f.getMonth() + 1,
    anio: anio || null,
    createdAt: Date.now(),
  });
}

// Emojis para elegir al apuntar un evento (también se puede escribir otro)
export const EMOJIS_EVENTO = ['📌', '🩺', '🦷', '💊', '✈️', '🎉', '🍽️', '💼', '📚', '🎮', '🎬', '🎵', '🏋️', '⚽', '❤️', '🛒'];

export const anadirEvento = (titulo, fecha, hora = '', nota = '', emoji = '📌') =>
  db.fechas.add({ tipo: 'evento', titulo: titulo.trim(), fecha, hora, nota: nota.trim(), emoji, createdAt: Date.now() });

export const borrarFecha = (id) => db.fechas.delete(id);

// ---------- Fechas de un periodo ----------

/** Día de un cumpleaños en un año (el 29 de febrero, en años no bisiestos, pasa al 28). */
const diaCumple = (c, anio) => clave(new Date(anio, c.mes - 1, Math.min(c.dia, getDaysInMonth(new Date(anio, c.mes - 1, 1)))));

/**
 * Todas las fechas entre dos días ('YYYY-MM-DD', ambos incluidos), ordenadas:
 * { id, fecha, tipo, titulo, detalle, hora?, borrable? }
 */
export async function cargarFechas(desde, hasta) {
  const [propias, suscripciones, animes] = await Promise.all([
    db.fechas.toArray(),
    db.suscripciones.toArray(),
    db.animes.toArray(),
  ]);
  const lista = [];

  // Cumpleaños: se repiten cada año
  const anioDesde = Number(desde.slice(0, 4));
  const anioHasta = Number(hasta.slice(0, 4));
  for (const c of propias.filter((f) => f.tipo === 'cumple')) {
    for (let anio = anioDesde; anio <= anioHasta; anio++) {
      if (c.anio && anio < c.anio) continue; // antes de nacer no hay cumpleaños
      const fecha = diaCumple(c, anio);
      if (fecha < desde || fecha > hasta) continue;
      const edad = c.anio ? anio - c.anio : null;
      lista.push({
        id: `c${c.id}-${anio}`, idPropio: c.id, fecha, tipo: 'cumple', titulo: c.nombre,
        detalle: edad > 0 ? `Cumple ${edad} años` : 'Cumpleaños', borrable: true,
      });
    }
  }

  // Eventos y citas
  for (const e of propias.filter((f) => f.tipo === 'evento' && f.fecha >= desde && f.fecha <= hasta)) {
    lista.push({
      id: `e${e.id}`, idPropio: e.id, fecha: e.fecha, tipo: 'evento', titulo: e.titulo,
      detalle: e.nota, hora: e.hora, emoji: e.emoji ?? TIPOS.evento.icono, borrable: true,
    });
  }

  // Renovaciones de suscripciones (las de cada mes del periodo)
  for (let d = parseISO(`${desde.slice(0, 7)}-01`); clave(d) <= hasta; d = addDays(d, getDaysInMonth(d))) {
    for (const cobro of cobrosDelMes(suscripciones, format(d, 'yyyy-MM'), '9999-12-31')) {
      if (cobro.fecha < desde || cobro.fecha > hasta) continue;
      lista.push({ id: cobro.id, fecha: cobro.fecha, tipo: 'renovacion', titulo: cobro.nota, detalle: formatoEuros(cobro.importe) });
    }
  }

  // Próximo episodio de las series que estás viendo o llevas al día
  for (const a of animes) {
    if (!['viendo', 'aldia'].includes(a.estado) || !a.proximo) continue;
    const fecha = clave(new Date(a.proximo.fecha));
    if (fecha < desde || fecha > hasta) continue;
    lista.push({
      id: `a${a.id}`, fecha, tipo: 'estreno', titulo: a.titulo, detalle: `Episodio ${a.proximo.episodio}`,
      hora: format(new Date(a.proximo.fecha), 'HH:mm'),
    });
  }

  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''));
}

/** Días entrenados (con tipo) en un periodo: solo se marcan de forma sutil. */
export async function cargarEntrenos(desde, hasta) {
  const w = await db.workouts.where('date').between(desde, hasta, true, true).toArray();
  return new Set(w.filter((x) => x.type).map((x) => x.date));
}

/**
 * Lo que viene a partir de hoy (los próximos 365 días), separado en dos listas:
 * `pagos` (el próximo cobro de cada suscripción) y `fechas` (estrenos, cumpleaños
 * y eventos), cada una como mucho `max`.
 */
export async function cargarProximas(max = 12) {
  const hoy = claveHoy();
  const lista = await cargarFechas(hoy, clave(addDays(new Date(), 365)));
  // Las suscripciones solo una vez (su próximo cobro), no cada mes
  const vistas = new Set();
  const pagos = lista.filter((f) => {
    if (f.tipo !== 'renovacion' || vistas.has(f.titulo)) return false;
    vistas.add(f.titulo);
    return true;
  });
  const limiteCumples = clave(addDays(new Date(), DIAS_CUMPLES));
  return {
    pagos: pagos.slice(0, max),
    // Los cumpleaños, solo si faltan 30 días o menos
    fechas: lista.filter((f) => f.tipo !== 'renovacion' && (f.tipo !== 'cumple' || f.fecha <= limiteCumples)).slice(0, max),
  };
}

/** "Hoy", "Mañana", "En 5 días" */
export function cuentaAtras(fecha) {
  const dias = differenceInCalendarDays(parseISO(fecha), new Date());
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias < 0) return `Hace ${-dias} días`;
  return `En ${dias} días`;
}

// Los cumpleaños solo se listan si faltan como mucho estos días (decisión del usuario)
export const DIAS_CUMPLES = 30;

/** Cumpleaños de los próximos 30 días, ordenados por el próximo que llega. */
export async function cargarCumples() {
  const hoy = claveHoy();
  const anio = new Date().getFullYear();
  const cumples = await db.fechas.where('tipo').equals('cumple').toArray();
  return cumples
    .map((c) => {
      let proximo = diaCumple(c, anio);
      if (proximo < hoy) proximo = diaCumple(c, anio + 1);
      const edad = c.anio ? Number(proximo.slice(0, 4)) - c.anio : null;
      return { ...c, proximo, edad };
    })
    .filter((c) => c.proximo <= clave(addDays(new Date(), DIAS_CUMPLES)))
    .sort((a, b) => a.proximo.localeCompare(b.proximo));
}
