// Mapa del cuerpo: siluetas de frente y de espaldas (librería react-body-highlighter)
// con cada músculo coloreado según el rango de su ejercicio clave (E → S, colores del Sistema).
// Debajo, una casilla por ejercicio con su marca actual (y el récord si es mayor) y el progreso.
import { Link, useNavigate } from 'react-router-dom';
import Model from 'react-body-highlighter';
import { RANGOS, textoValor } from '../marcas.js';
import styles from './MapaCuerpo.module.css';

// Color de cada rango: la librería usa colores[frecuencia - 1], así que la
// "frecuencia" de cada ejercicio es su rango + 1 (E = 1 … S = 6)
const COLORES = RANGOS.map((r) => r.color);
const COLOR_CUERPO = '#3a3a40'; // músculos sin marca todavía

/** ejercicios: lista de cargarEjercicios() */
export default function MapaCuerpo({ ejercicios }) {
  const navigate = useNavigate();

  const datos = ejercicios
    .filter((e) => e.rango >= 0)
    .map((e) => ({ name: e.id, muscles: e.muscles, frequency: e.rango + 1 }));

  // Al tocar un músculo se abre su ejercicio
  const alTocar = ({ muscle }) => {
    const e = ejercicios.find((x) => x.muscles.includes(muscle));
    if (e) navigate(`/gym/marca/${e.id}`);
  };

  const modelo = (tipo, titulo) => (
    <figure className={styles.figura}>
      <Model
        type={tipo}
        data={datos}
        highlightedColors={COLORES}
        bodyColor={COLOR_CUERPO}
        onClick={alTocar}
        style={{ width: '100%' }}
        svgStyle={{ width: '100%', height: 'auto' }}
      />
      <figcaption className={styles.titulo}>{titulo}</figcaption>
    </figure>
  );

  return (
    <div className={styles.mapa}>
      <div className={styles.siluetas}>
        {modelo('anterior', 'Frente')}
        {modelo('posterior', 'Espalda')}
      </div>

      {/* Leyenda de rangos */}
      <ul className={styles.leyenda} aria-label="Rangos">
        {RANGOS.map((r) => (
          <li key={r.id} style={{ color: r.color }}>{r.nombre}</li>
        ))}
      </ul>

      {/* Una casilla por ejercicio clave */}
      <ul className={styles.ejercicios}>
        {ejercicios.map((e) => {
          const rango = e.rango >= 0 ? RANGOS[e.rango] : null;
          return (
            <li key={e.id}>
              <Link to={`/gym/marca/${e.id}`} className={styles.ejercicio} style={{ '--rango': rango?.color ?? '#5a5a60' }}>
                <span className={styles.placa}>{rango?.nombre ?? '–'}</span>
                <span className={styles.info}>
                  <span className={styles.zona}>{e.zona}</span>
                  <span className={styles.nombre}>{e.nombre}</span>
                  <span className={styles.barra}>
                    <span className={styles.relleno} style={{ width: `${e.porcentaje}%` }} />
                  </span>
                </span>
                <span className={styles.valores}>
                  <span className={styles.mejor}>{e.actual == null ? '—' : textoValor(e.actual, e.unidad)}</span>
                  <span className={styles.objetivo}>/ {textoValor(e.objetivo, e.unidad)}</span>
                  {e.mejor != null && e.mejor > e.actual && (
                    <span className={styles.objetivo}>Récord {textoValor(e.mejor, e.unidad)}</span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
