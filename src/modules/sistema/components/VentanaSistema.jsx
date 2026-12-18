// Ventana emergente del Sistema (subida de nivel, rango ascendido, penalización).
// Una foto arriba y el mensaje en una ventana luminosa. Solo se cierra con la X.
import Rotulo from './Rotulo.jsx';
import sistema from '../sistema.module.css';
import styles from './VentanaSistema.module.css';

export default function VentanaSistema({ tono = 'azul', imagen, encuadre = 'center', rotulo, onCerrar, children }) {
  return (
    <div className={`${styles.capa} ${tono === 'rojo' ? styles.rojo : ''}`} role="alertdialog" aria-label={rotulo}>
      <div className={`${sistema.ventana} ${styles.ventana}`}>
        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {imagen && (
          <div className={styles.foto} style={{ backgroundImage: `url(${imagen})`, backgroundPosition: encuadre }} />
        )}
        <Rotulo>{rotulo}</Rotulo>
        <div className={styles.cuerpo}>{children}</div>
      </div>
    </div>
  );
}
