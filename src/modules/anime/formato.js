// Textos que se muestran en las tarjetas (progreso, próximo episodio)
import { formatDistanceToNowStrict, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { episodiosEmitidos } from './data.js';

/** "Ep. 7 / 12", "Ep. 7 / ?" si aún no se sabe el total, o aviso de temporada por estrenar */
export function textoProgreso(a) {
  if (a.emision === 'NOT_YET_RELEASED' && a.progreso === 0) return 'Nueva temporada próximamente';
  return `Ep. ${a.progreso} / ${a.episodios ?? '?'}`;
}

/** Porcentaje para la barra: sobre el total, o sobre lo emitido si no hay total */
export function porcentaje(a) {
  const total = a.episodios ?? Math.max(episodiosEmitidos(a), a.progreso, 1);
  return Math.min(100, Math.round((a.progreso / total) * 100));
}

/** "Ep. 12 en 2 días (vie 20:30)" o null si no hay próximo episodio futuro */
export function textoProximo(a) {
  if (!a.proximo || a.proximo.fecha <= Date.now()) return null;
  const fecha = new Date(a.proximo.fecha);
  const falta = formatDistanceToNowStrict(fecha, { locale: es });
  return `Ep. ${a.proximo.episodio} en ${falta} (${format(fecha, 'EEE HH:mm', { locale: es })})`;
}

/** Estado de emisión en español */
export const textoEmision = (e) =>
  ({
    RELEASING: 'En emisión',
    FINISHED: 'Finalizado',
    NOT_YET_RELEASED: 'Próximamente',
    HIATUS: 'En pausa',
    CANCELLED: 'Cancelado',
  })[e] ?? '';
