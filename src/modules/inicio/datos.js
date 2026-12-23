// Datos vivos de cada tarjeta de Inicio: una frase corta por apartado.
// Se leen directamente de la base de datos para no cargar el código de cada apartado.
import { format } from 'date-fns';
import { db } from '../../db/db.js';
import { episodiosEmitidos } from '../anime/data.js';
import { cargarCumplidas, cargarEstado, cargarMisiones, claveHoy, esSemanal } from '../sistema/data.js';
import { cargarMes, claveMes, formatoEuros } from '../economia/data.js';
import { cargarProximas, cuentaAtras } from '../calendario/data.js';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export async function cargarResumen() {
  const mes = format(new Date(), 'yyyy-MM');
  const [workouts, animes, misiones, hechas, links, canciones, economia, proximas, ideas] = await Promise.all([
    db.workouts.where('date').startsWith(mes).toArray(),
    db.animes.toArray(),
    // Solo las diarias (las semanales no cuentan en el "3/5" del día)
    cargarMisiones().then((ms) => ms.filter((m) => !esSemanal(m))),
    cargarCumplidas(claveHoy()),
    db.links.where('estado').equals('pendiente').count(),
    db.canciones.where('estado').equals('pendiente').count(),
    cargarMes(claveMes(new Date())),
    cargarProximas(1),
    db.ideas.filter((i) => !i.hecha).count(),
  ]);

  const entrenos = workouts.filter((w) => w.type).length;
  const porVer = animes.filter((a) => a.estado === 'aldia' && episodiosEmitidos(a) > a.progreso).length;
  const viendo = animes.filter((a) => a.estado === 'viendo').length;
  const hechasHoy = misiones.filter((m) => hechas.has(m.id)).length;

  return {
    gym: entrenos ? `${plural(entrenos, 'día', 'días')} este mes` : 'Sin entrenos este mes',
    anime: porVer
      ? `${plural(porVer, 'episodio', 'episodios')} por ver`
      : viendo
        ? `${plural(viendo, 'serie', 'series')} viendo`
        : `${plural(animes.length, 'serie', 'series')}`,
    sistema: misiones.length ? `Misiones ${hechasHoy}/${misiones.length}` : 'Sin misiones',
    links: links ? `${plural(links, 'carta pendiente', 'cartas pendientes')}` : 'Nada pendiente',
    musica: canciones ? `${plural(canciones, 'canción', 'canciones')} por escuchar` : 'Nada por escuchar',
    economia: economia.presupuesto
      ? `${formatoEuros(economia.total)} de ${formatoEuros(economia.presupuesto)}`
      : `${formatoEuros(economia.total)} este mes`,
    calendario: (() => {
      // Lo más cercano entre pagos y fechas
      const p = [...proximas.pagos, ...proximas.fechas].sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
      return p ? `${cuentaAtras(p.fecha)}: ${p.titulo}` : 'Nada a la vista';
    })(),
    ideas: ideas ? plural(ideas, 'idea apuntada', 'ideas apuntadas') : 'Papel en blanco',
    ajustes: 'Copia de seguridad',
  };
}

/** Nivel y racha, para la tarjeta de Sistema. */
export async function cargarCazador() {
  const { nivel, racha } = await cargarEstado();
  return { nivel, racha };
}

// ---------- Orden y apartados ocultos (modo editar de Inicio) ----------
// Se guardan en settings: 'inicio.orden2' (ids en orden; 'inicio.orden', el anterior al cambio
// de prioridad del 2026-12-24, ya no se usa), 'inicio.ocultos' (ids ocultos)
// e 'inicio.anchas' (ids de las tarjetas que ocupan las dos columnas; null = las de serie).

export async function cargarDisposicion() {
  const [orden, ocultos, anchas] = await Promise.all([
    db.settings.get('inicio.orden2'),
    db.settings.get('inicio.ocultos'),
    db.settings.get('inicio.anchas'),
  ]);
  return { orden: orden?.value ?? [], ocultos: ocultos?.value ?? [], anchas: anchas?.value ?? null };
}

/** Guarda solo lo que se pase (orden, ocultos y/o anchas). */
export function guardarDisposicion({ orden, ocultos, anchas }) {
  const filas = [];
  if (orden) filas.push({ key: 'inicio.orden2', value: orden });
  if (ocultos) filas.push({ key: 'inicio.ocultos', value: ocultos });
  if (anchas) filas.push({ key: 'inicio.anchas', value: anchas });
  return db.settings.bulkPut(filas);
}
