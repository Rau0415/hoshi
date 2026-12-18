// Animación al subir de rango un músculo: el "sello de rango".
// La silueta en tinta con solo ese músculo iluminado en el color del rango nuevo,
// líneas de acción y una letra enorme que cae como un sello. Solo se cierra con la X.
import Model from 'react-body-highlighter';
import { RANGOS } from '../marcas.js';
import styles from './SelloRango.module.css';

// Músculos que se ven mejor de espaldas
const DE_ESPALDAS = ['dominadas', 'pushdown'];

/** ejercicio: de cargarEjercicios(); rango: índice nuevo (0 = E … 5 = S); record: texto o null */
export default function SelloRango({ ejercicio, rango, record, onCerrar }) {
  const r = RANGOS[rango];
  const anterior = RANGOS[rango - 1];

  return (
    <div className={styles.capa} role="alertdialog" aria-label={`${ejercicio.zona}: rango ${r.nombre}`}>
      <div className={styles.hoja} style={{ '--rango': r.color }}>
        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
            strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {/* Líneas de acción que giran despacio detrás de la silueta */}
        <div className={styles.lineas} aria-hidden="true" />

        <div className={styles.silueta} aria-hidden="true">
          <Model
            type={DE_ESPALDAS.includes(ejercicio.id) ? 'posterior' : 'anterior'}
            data={[{ name: ejercicio.id, muscles: ejercicio.muscles, frequency: 1 }]}
            highlightedColors={[r.color]}
            bodyColor="#d9d0bc"
            style={{ width: '100%' }}
            svgStyle={{ width: '100%', height: 'auto' }}
          />
        </div>

        {/* El sello: la letra del rango nuevo */}
        <div className={styles.sello}>
          <span className={styles.letra}>{r.nombre}</span>
        </div>

        <div className={styles.cartela}>
          <p className={styles.zona}>{ejercicio.zona}</p>
          <p className={styles.texto}>
            Rango {anterior ? `${anterior.nombre} → ` : ''}{r.nombre}
          </p>
          {record && <p className={styles.record}>{record}</p>}
        </div>
      </div>
    </div>
  );
}
