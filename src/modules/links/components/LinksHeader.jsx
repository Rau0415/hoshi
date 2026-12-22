// Cabecera de Links: una foto de Hunter x Hunter con fundido al verde del bosque
import links from '../links.module.css';
import styles from './LinksHeader.module.css';

export default function LinksHeader({ imagen, encuadre = 'center', titulo, subtitulo, children }) {
  return (
    <header className={styles.cabecera} data-cabecera>
      <img data-fondo src={imagen} alt="" />
      <img className={styles.imagen} src={imagen} style={{ objectPosition: encuadre }} alt="" />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
        <h1 className={`${links.titulo} ${styles.titulo}`}>{titulo}</h1>
        {children}
      </div>
    </header>
  );
}
