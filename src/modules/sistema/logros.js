// Colección de logros: series con varios niveles, calculadas con los registros de cada
// apartado. Como la XP, no se guardan: si se borra lo que dio un logro, deja de contar.
import { db } from '../../db/db.js';
import { cargarEjercicios } from '../gym/marcas.js';
import { cargarDiasEntrenados, mejorRacha } from '../gym/data.js';
import { cargarEstado, semanaDe } from './data.js';

const maximo = (lista) => lista.reduce((m, n) => Math.max(m, n), 0);

/** Cada serie: apartado, nombre, valor actual, niveles (de menor a mayor) y, si no son números, su texto. */
async function cargarSeries() {
  const [estado, dias, ejercicios, retos, animes, links, canciones, gastos] = await Promise.all([
    cargarEstado(),
    cargarDiasEntrenados(),
    cargarEjercicios(),
    db.retos.toArray(),
    db.animes.where('estado').equals('terminado').count(),
    db.links.where('estado').equals('vista').count(),
    db.canciones.where('estado').equals('escuchada').count(),
    db.gastos.toArray(),
  ]);
  const delSistema = [...estado.dias.values()];
  const fechas = [...dias.keys()];

  // Días entrenados de cada semana, para contar las de 4 o más
  const porSemana = new Map();
  for (const f of fechas) porSemana.set(semanaDe(f).lunes, (porSemana.get(semanaDe(f).lunes) ?? 0) + 1);

  return [
    { id: 'racha', apartado: 'sistema', nombre: 'Racha de misiones', unidad: 'días seguidos', valor: maximo(delSistema.map((d) => d.racha)), niveles: [3, 7, 14, 30, 60, 100] },
    { id: 'misiones', apartado: 'sistema', nombre: 'Misiones cumplidas', unidad: 'misiones', valor: delSistema.reduce((s, d) => s + d.hechas, 0), niveles: [10, 50, 100, 250, 500, 1000] },
    { id: 'cazador', apartado: 'sistema', nombre: 'Rango de cazador', unidad: 'de nivel', valor: estado.nivel, niveles: [10, 20, 35, 50, 75], textos: ['D', 'C', 'B', 'A', 'S'] },
    { id: 'retos', apartado: 'sistema', nombre: 'Retos completados', unidad: 'retos', valor: retos.filter((r) => r.completadoEn).length, niveles: [1, 5, 10, 25] },
    { id: 'entrenos', apartado: 'gym', nombre: 'Entrenos', unidad: 'entrenos', valor: fechas.length, niveles: [10, 25, 50, 75, 100, 150, 200] },
    { id: 'semanas', apartado: 'gym', nombre: 'Semanas seguidas', unidad: 'semanas', valor: mejorRacha(fechas), niveles: [2, 4, 8, 12, 26, 52] },
    { id: 'cuatro', apartado: 'gym', nombre: 'Semanas de 4 días', unidad: 'semanas', valor: [...porSemana.values()].filter((n) => n >= 4).length, niveles: [1, 5, 10, 25] },
    // Con el récord de cada músculo, no con la última marca: lo conseguido se queda
    { id: 'musculos', apartado: 'gym', nombre: 'Músculos en rango S', unidad: 'músculos', valor: ejercicios.filter((e) => e.mejor != null && e.mejor >= e.objetivo).length, niveles: [1, 3, 6] },
    { id: 'series', apartado: 'anime', nombre: 'Series terminadas', unidad: 'series', valor: animes, niveles: [10, 25, 50, 100] },
    { id: 'libro', apartado: 'links', nombre: 'Cartas en el Libro', unidad: 'cartas', valor: links, niveles: [5, 10, 25, 50, 100] },
    { id: 'canciones', apartado: 'musica', nombre: 'Canciones escuchadas', unidad: 'canciones', valor: canciones, niveles: [5, 25, 50, 100] },
    { id: 'meses', apartado: 'economia', nombre: 'Meses apuntando gastos', unidad: 'meses', valor: new Set(gastos.map((g) => g.fecha.slice(0, 7))).size, niveles: [1, 3, 6, 12] },
  ];
}

/**
 * Todo lo que enseña la pantalla: series, conseguidos (ids 'serie:nivel'), total
 * y `cerca`, la serie a la que le falta menos (en proporción) para el siguiente nivel.
 */
export async function cargarLogros() {
  const series = (await cargarSeries()).map((s) => ({
    ...s,
    hechos: s.niveles.filter((n) => s.valor >= n).length,
    siguiente: s.niveles.find((n) => s.valor < n) ?? null,
  }));
  const conseguidos = series.flatMap((s) => s.niveles.slice(0, s.hechos).map((n) => `${s.id}:${n}`));
  const cerca = series
    .filter((s) => s.siguiente && s.valor > 0)
    .sort((a, b) => b.valor / b.siguiente - a.valor / a.siguiente)[0] ?? null;
  return { series, conseguidos, total: series.reduce((t, s) => t + s.niveles.length, 0), cerca };
}

// ---------- Logros nuevos (los que aún no se han visto en la pantalla) ----------

const CLAVE_VISTOS = 'sistema.logrosVistos';

/** Ids ya vistos, o null si nunca se ha abierto la pantalla. */
export const cargarLogrosVistos = async () => (await db.settings.get(CLAVE_VISTOS))?.value ?? null;

/** Da por vistos los conseguidos (solo escribe si hay alguno nuevo). */
export async function verLogros(conseguidos) {
  const vistos = await cargarLogrosVistos();
  if (vistos && conseguidos.every((id) => vistos.includes(id))) return;
  await db.settings.put({ key: CLAVE_VISTOS, value: [...new Set([...(vistos ?? []), ...conseguidos])] });
}
