// Cabecera del apartado Anime: cada vez que entras sale una de las fotos de ambiente,
// con un fundido hacia el cielo nocturno del fondo.
import { useState } from 'react';
import { FOTOS_CABECERA } from '../fotos.js';
import anime from '../anime.module.css';
import styles from './AnimeHeader.module.css';

// Se recuerda la última foto para no repetir la misma dos veces seguidas
const CLAVE = 'hoshi.anime.ultimaFoto';

function elegirFoto() {
  const anterior = Number(sessionStorage.getItem(CLAVE) ?? -1);
  let i = Math.floor(Math.random() * FOTOS_CABECERA.length);
  if (i === anterior) i = (i + 1) % FOTOS_CABECERA.length;
  sessionStorage.setItem(CLAVE, String(i));
  return FOTOS_CABECERA[i];
}

export default function AnimeHeader({ children }) {
  // useState con función: la foto se elige una sola vez al montar la pantalla
  const [foto] = useState(elegirFoto);

  return (
    <header className={styles.cabecera}>
      <img className={styles.imagen} src={foto.src} style={{ objectPosition: foto.encuadre }} alt="" />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido}>
        <h1 className={`${anime.brillo} ${styles.titulo}`}>Anime</h1>
        {children}
      </div>
    </header>
  );
}
