// Cabecera de Links: una foto de Hunter x Hunter con fundido al verde del bosque
import links from '../links.module.css';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import styles from './LinksHeader.module.css';

export default function LinksHeader({ imagen, encuadre = 'center', imagenPC, encuadrePC, titulo, subtitulo, children }) {
  return (
    <header className={styles.cabecera} data-cabecera>
      <FotoCabecera movil={imagen} encuadre={encuadre} pc={imagenPC} encuadrePC={encuadrePC} className={styles.imagen} />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
        <h1 className={`${links.titulo} ${styles.titulo}`}>{titulo}</h1>
        {children}
      </div>
    </header>
  );
}
