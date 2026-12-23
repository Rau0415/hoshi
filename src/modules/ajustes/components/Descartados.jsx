// Versiones que no se han usado porque lo mismo se cambió en dos dispositivos a la vez
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { olvidarDescartado, recuperarDescartado } from '../../../sync/aplicar.js';
import ajustes from '../AjustesPage.module.css';
import styles from './HoshiServer.module.css';

const TIPOS = {
  settings: 'Ajuste', workouts: 'Entreno', marcas: 'Marca', animes: 'Anime', misiones: 'Misión', cumplidas: 'Misión hecha',
  retos: 'Reto', links: 'Link', canciones: 'Música', gastos: 'Gasto', suscripciones: 'Suscripción', fechas: 'Fecha',
  carpetas: 'Carpeta de ideas', ideas: 'Idea',
};
const AJUSTES = {
  'gym.objetivos': 'Objetivos del Gym', 'gym.cabecera': 'Cabecera del Gym', 'economia.presupuesto': 'Presupuesto',
};
const euros = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

/** Lo que distingue a esa versión, en una línea. */
function describir({ tabla, syncId, datos: d }) {
  switch (tabla) {
    case 'settings':
      return [AJUSTES[syncId], syncId === 'economia.presupuesto' && d.value != null && euros(d.value)];
    case 'workouts': return [d.date, d.type ?? 'sin tipo', d.notes];
    case 'marcas': return [d.ejercicio, d.valor, d.fecha];
    case 'animes': return [d.titulo, `ep. ${d.progreso}`, d.estado, d.nota];
    case 'cumplidas': return [d.fecha, d.valor];
    case 'gastos': return [euros(d.importe), d.nota, d.fecha];
    case 'suscripciones': return [d.nombre, euros(d.importe)];
    case 'misiones': return [d.nombre, d.objetivo];
    case 'canciones': return [d.titulo, d.artista];
    case 'ideas': return [d.titulo, d.texto.length > 120 ? `${d.texto.slice(0, 120)}…` : d.texto];
    default: return [d.titulo ?? d.nombre, d.fecha];
  }
}

export default function Descartados({ lista }) {
  const [error, setError] = useState('');
  const recuperar = (id) => recuperarDescartado(id).catch(() => setError('No se ha podido recuperar.'));
  return (
    <div className={ajustes.pizarra}>
      <h3 className={styles.tituloDescartados}>Cambios en dos sitios</h3>
      <p className={ajustes.aviso}>
        Esto se cambió en dos dispositivos a la vez y solo ha quedado una versión. Esta es la otra, por si la prefieres.
      </p>
      <ul className={styles.dispositivos}>
        {lista.map((c) => (
          <li key={c.id}>
            <span>
              {describir(c).filter((x) => x !== null && x !== undefined && x !== '' && x !== false).join(' · ')}
              <small>{TIPOS[c.tabla]} · {format(c.fecha, 'd MMM, HH:mm', { locale: es })}</small>
            </span>
            <button onClick={() => recuperar(c.id)}>Usar esta</button>
            <button onClick={() => olvidarDescartado(c.id)} aria-label="Descartar esta versión">✕</button>
          </li>
        ))}
      </ul>
      {error && <p className={`${ajustes.mensaje} ${ajustes.error}`} role="alert">{error}</p>}
    </div>
  );
}
