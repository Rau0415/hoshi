// Cabecera con foto de las pantallas interiores de Gym (entreno, progreso y marcas):
// cada una tiene su escena, con el botón de volver y el título encima.
import BackButton from '../../../shared/BackButton.jsx';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import gym from '../gym.module.css';
import cabecera from './GymHeader.module.css';
import styles from './Escena.module.css';

export default function Escena({ foto, encuadre, encuadrePC, titulo, subtitulo, volver, children }) {
  return (
    <header className={styles.escena} data-cabecera="baja">
      <FotoCabecera movil={foto} encuadre={encuadre} encuadrePC={encuadrePC} className={styles.imagen} />
      <div className={cabecera.trama} aria-hidden="true" />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.volver}><BackButton fallback={volver} /></div>
      <div className={styles.contenido} data-titulo>
        <h1 className={`${gym.tinta} ${styles.titulo}`}>{titulo}</h1>
        {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
        {children}
      </div>
    </header>
  );
}
