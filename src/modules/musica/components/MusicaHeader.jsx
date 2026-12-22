// Cabecera de Música: los ojos de Reze bajo la lluvia, con fundido a la noche
import cabecera from '../assets/reze-lluvia.jpg';
import musica from '../musica.module.css';
import styles from './MusicaHeader.module.css';

export default function MusicaHeader({ children }) {
  return (
    <header className={styles.cabecera} data-cabecera>
      <img data-fondo src={cabecera} alt="" />
      <img className={styles.imagen} src={cabecera} alt="" />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        <p className={styles.subtitulo}>Chainsaw Man · Reze</p>
        <h1 className={`${musica.titulo} ${styles.titulo}`}>Música</h1>
        {children}
      </div>
    </header>
  );
}
