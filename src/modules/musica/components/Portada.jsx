// Portada de una canción con un vinilo asomando por detrás (o la carátula sola en playlists)
import { useState } from 'react';
import styles from './Portada.module.css';

export default function Portada({ cancion, tamano = 56, vinilo = true, girando = false }) {
  const [fallo, setFallo] = useState(false);
  const src = cancion.portada && !fallo ? cancion.portada : null;

  return (
    <div
      className={`${styles.portada} ${vinilo ? styles.conVinilo : ''}`}
      style={{ '--tam': `${tamano}px` }}
      aria-hidden="true"
    >
      {vinilo && (
        <span className={`${styles.vinilo} ${girando ? styles.girando : ''}`}>
          <span className={styles.etiqueta} style={src ? { backgroundImage: `url(${src})` } : undefined} />
        </span>
      )}
      <span className={styles.caratula}>
        {src ? (
          <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFallo(true)} />
        ) : (
          // Sin portada: una nota musical sobre morado
          <svg viewBox="0 0 24 24" width="45%" height="45%" fill="currentColor">
            <path d="M9 18.5a2.5 2.5 0 1 1-2-2.45V5.5l11-2v11a2.5 2.5 0 1 1-2-2.45V7.1l-7 1.27v10.13z" />
          </svg>
        )}
      </span>
    </div>
  );
}
