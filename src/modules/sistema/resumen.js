// Resumen semanal: lo hecho en una semana (lunes a domingo) comparado con la anterior.
// No guarda nada: se calcula con los registros de cada apartado.
import { addDays, format, parseISO, subDays, subWeeks } from 'date-fns';
import { db } from '../../db/db.js';
import { claveMes, cobrosDelMes } from '../economia/data.js';
import { xpMarcas } from '../gym/marcas.js';
import { XP_GYM, cargarEstado, claveHoy, semanaDe, xpReto } from './data.js';

const clave = (d) => format(d, 'yyyy-MM-dd');
const suma = (lista, valor) => lista.reduce((s, x) => s + valor(x), 0);

/** Lunes de la semana anterior o siguiente a la de `lunes`. */
export const moverSemana = (lunes, n) => clave(addDays(parseISO(lunes), 7 * n));

/** Cifras entre dos días, ambos incluidos. */
async function cifras(desde, hasta, estado) {
  const dentro = (fecha) => fecha >= desde && fecha <= hasta;
  const [workouts, retos, animes, gastos, suscripciones, xpMarcasAntes, xpMarcasDespues] = await Promise.all([
    db.workouts.where('date').between(desde, hasta, true, true).toArray(),
    db.retos.toArray(),
    db.animes.toArray(),
    db.gastos.where('fecha').between(desde, hasta, true, true).toArray(),
    db.suscripciones.toArray(),
    xpMarcas(clave(subDays(parseISO(desde), 1))),
    xpMarcas(hasta),
  ]);

  const dias = [];
  for (let d = parseISO(desde); clave(d) <= hasta; d = addDays(d, 1)) dias.push(clave(d));
  const entrenados = new Set(workouts.filter((w) => w.type).map((w) => w.date));
  const retosHechos = retos.filter((r) => r.completadoEn && dentro(clave(new Date(r.completadoEn))));

  // La semana puede caer entre dos meses
  const cobros = [...new Set([desde, hasta].map((f) => claveMes(parseISO(f))))]
    .flatMap((mes) => cobrosDelMes(suscripciones, mes, hasta))
    .filter((c) => dentro(c.fecha));

  return {
    entrenados,
    completos: new Set(dias.filter((f) => estado.dias.get(f)?.completo)),
    entrenos: entrenados.size,
    misiones: suma(dias, (f) => estado.dias.get(f)?.hechas ?? 0),
    racha: estado.dias.get(hasta)?.racha ?? 0,
    xp:
      suma(dias, (f) => estado.dias.get(f)?.xp ?? 0) +
      entrenados.size * XP_GYM +
      suma(retosHechos, (r) => xpReto(r.rango)) +
      xpMarcasDespues - xpMarcasAntes,
    // null: todavía no se había apuntado ningún episodio con su día
    episodios: animes.some((a) => a.vistos) ? suma(animes, (a) => suma(dias, (f) => a.vistos?.[f] ?? 0)) : null,
    gasto: suma(gastos, (g) => g.importe) + suma(cobros, (c) => c.importe),
  };
}

/**
 * Resumen de la semana que empieza en `lunes`. Si aún no ha terminado, se compara con
 * los mismos días de la anterior (de lunes a hoy), para que la comparación sea justa.
 */
export async function cargarResumenSemana(lunes) {
  const hoy = claveHoy();
  const { domingo } = semanaDe(lunes);
  const enCurso = domingo > hoy;
  const hasta = enCurso ? hoy : domingo;
  const estado = await cargarEstado();
  const [actual, anterior] = await Promise.all([
    cifras(lunes, hasta, estado),
    cifras(moverSemana(lunes, -1), clave(subWeeks(parseISO(hasta), 1)), estado),
  ]);
  return { lunes, domingo, hasta, enCurso, actual, anterior };
}

/** ¿Se hizo algo esa semana? (el gasto no cuenta: las suscripciones se cobran solas) */
export const haySemana = (c) => c.entrenos > 0 || c.misiones > 0 || c.xp > 0 || c.episodios > 0;
