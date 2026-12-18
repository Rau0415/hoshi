// Racha de días con todas las misiones hechas: llama azul + número de días.
// Sin racha, la llama sale apagada (gris).
import styles from './Racha.module.css';

export default function Racha({ dias, grande = false }) {
  const activa = dias > 0;
  return (
    <span
      className={`${styles.racha} ${activa ? styles.activa : ''} ${grande ? styles.grande : ''}`}
      aria-label={`Racha de ${dias} ${dias === 1 ? 'día' : 'días'}`}
    >
      <svg viewBox="0 0 24 24" className={styles.llama} aria-hidden="true">
        {/* Llama exterior e interior */}
        <path d="M12 2c1 3.5 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.4-5.2.2 1.7 1 2.8 2.1 3.2C10.6 8 11.3 5 12 2z" />
        <path className={styles.nucleo} d="M12 12.5c.6 1.5 2.4 2.4 2.4 4.4a2.4 2.4 0 0 1-4.8 0c0-1.3.7-2.2 1.4-2.8.1.7.5 1.1 1 1.2-.3-1-.2-1.9 0-2.8z" />
      </svg>
      <span className={styles.numero}>{dias}</span>
    </span>
  );
}
