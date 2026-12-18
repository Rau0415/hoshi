// Animación "carta conseguida": la carta se da la vuelta entre destellos dorados
// y se guarda en el Libro. Se cierra solo con la X, como el resto de logros de la app.
import { useEffect } from 'react';
import Carta from './Carta.jsx';
import styles from './CartaConseguida.module.css';

export default function CartaConseguida({ link, onCerrar }) {
  // Cerrar también con Escape (en el PC)
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  return (
    <div className={styles.fondo} role="alertdialog" aria-modal="true" aria-labelledby="carta-conseguida">
      <div className={styles.rayos} aria-hidden="true" />

      <div className={styles.contenido}>
        <p className={styles.aviso}>Book</p>
        <h2 id="carta-conseguida" className={styles.titulo}>¡Carta conseguida!</h2>

        <div className={styles.giro}>
          {/* Reverso de la carta (el que se ve primero) */}
          <div className={styles.reverso} aria-hidden="true">
            <span>G</span>
            <span>I</span>
          </div>
          {/* Anverso: la carta del link */}
          <div className={styles.anverso}>
            <Carta link={link} conseguida />
          </div>
        </div>

        <p className={styles.pie}>
          Nº {String(link.numero).padStart(3, '0')} añadida al Libro
        </p>

        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
