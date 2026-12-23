// Cabecera de Música: los ojos de Reze bajo la lluvia, con fundido a la noche
import cabecera from '../assets/reze-lluvia.jpg';
import bannerReze from '../assets/banner-reze.jpg'; // la del PC
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import musica from '../musica.module.css';
import styles from './MusicaHeader.module.css';

export default function MusicaHeader({ children }) {
  return (
    <header className={styles.cabecera} data-cabecera>
      <FotoCabecera movil={cabecera} pc={bannerReze} encuadrePC="50% 45%" className={styles.imagen} />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        <p className={styles.subtitulo}>Chainsaw Man · Reze</p>
        <h1 className={`${musica.titulo} ${styles.titulo}`}>Música</h1>
        {children}
      </div>
    </header>
  );
}
