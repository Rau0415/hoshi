// Ventana al completar todas las misiones diarias ("QUEST CLEAR" del Sistema):
// un rótulo que se escanea de luz, la lista de recompensas y la racha con su multiplicador.
// Solo se cierra con la X.
import Racha from './Racha.jsx';
import Rotulo from './Rotulo.jsx';
import sistema from '../sistema.module.css';
import styles from './MisionCompletada.module.css';

export default function MisionCompletada({ xp, mult, racha, misiones, onCerrar }) {
  const multTexto = mult.toFixed(1).replace('.', ',');

  return (
    <div className={styles.capa} role="alertdialog" aria-label="Misión diaria completada">
      {/* Destello que recorre la pantalla al abrirse */}
      <div className={styles.destello} aria-hidden="true" />

      <div className={`${sistema.ventana} ${styles.ventana}`}>
        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <Rotulo icono="✓">Aviso</Rotulo>
        <p className={styles.mensaje}>[Has completado la misión diaria.]</p>

        <p className={`${sistema.brillo} ${styles.titulo}`}>
          <span>Misión</span>
          <span>completada</span>
        </p>

        <span className={`${sistema.meta} ${sistema.brillo} ${styles.meta}`}>Recompensas</span>
        <ul className={styles.recompensas}>
          <li style={{ animationDelay: '900ms' }}>
            <span>Misiones cumplidas</span>
            <strong>{misiones}/{misiones}</strong>
          </li>
          <li style={{ animationDelay: '1100ms' }}>
            <span>Experiencia</span>
            <strong className={sistema.brillo}>+{xp} XP</strong>
          </li>
          <li style={{ animationDelay: '1300ms' }}>
            <span>Racha</span>
            <strong><Racha dias={racha} grande /></strong>
          </li>
          <li style={{ animationDelay: '1500ms' }}>
            <span>Multiplicador</span>
            <strong className={sistema.brillo}>×{multTexto}</strong>
          </li>
        </ul>

        <p className={styles.pie} style={{ animationDelay: '1800ms' }}>
          {mult < 2
            ? 'Completa mañana todas las misiones para subir el multiplicador.'
            : 'Multiplicador al máximo. Mantén la racha.'}
        </p>
      </div>
    </div>
  );
}
