// Cabecera con foto de las pantallas interiores de Gym (entreno, progreso y marcas):
// en el iPhone cada una tiene su escena y en el PC comparten la mirada del usuario, con el botón de volver y el título encima.
import BackButton from '../../../shared/BackButton.jsx';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import mirada from '../assets/banner-mirada.jpg'; // la del PC, la misma en todas
import gym from '../gym.module.css';
import cabecera from './GymHeader.module.css';
import styles from './Escena.module.css';

export default function Escena({ foto, encuadre, titulo, subtitulo, volver, children }) {
  return (
    <header className={styles.escena} data-cabecera="baja">
      <FotoCabecera movil={foto} encuadre={encuadre} pc={mirada} encuadrePC="50% 55%" className={styles.imagen} />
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
