// Cabecera del apartado Anime: la foto de ambiente (Lucy en la luna),
// con un fundido hacia el cielo nocturno del fondo.
import { FOTO_CABECERA } from '../fotos.js';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import anime from '../anime.module.css';
import styles from './AnimeHeader.module.css';

export default function AnimeHeader({ children }) {
  return (
    <header className={styles.cabecera} data-cabecera>
      <FotoCabecera {...FOTO_CABECERA} className={styles.imagen} />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        <h1 className={`${anime.brillo} ${styles.titulo}`}>Anime</h1>
        {children}
      </div>
    </header>
  );
}
