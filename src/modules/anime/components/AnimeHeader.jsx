// Cabecera del apartado Anime: la foto de ambiente (Lucy en la luna),
// con un fundido hacia el cielo nocturno del fondo.
import { FOTO_CABECERA } from '../fotos.js';
import anime from '../anime.module.css';
import styles from './AnimeHeader.module.css';

export default function AnimeHeader({ children }) {
  return (
    <header className={styles.cabecera}>
      <img
        className={styles.imagen}
        src={FOTO_CABECERA.src}
        style={{ objectPosition: FOTO_CABECERA.encuadre }}
        alt=""
      />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido}>
        <h1 className={`${anime.brillo} ${styles.titulo}`}>Anime</h1>
        {children}
      </div>
    </header>
  );
}
