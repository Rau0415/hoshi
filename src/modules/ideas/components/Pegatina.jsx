// Una idea en la lista: un papel por recortar, con su casilla. Al hacerla, queda recortado
import { Link } from 'react-router-dom';
import { cambiarIdea } from '../data.js';
import Tijeras from './Tijeras.jsx';
import styles from './Pegatina.module.css';

export default function Pegatina({ idea, color, carpeta }) {
  const titulo = idea.titulo || 'Sin título';
  return (
    <article className={`${styles.pegatina} ${idea.hecha ? styles.hecha : ''}`} style={{ '--color': color }}>
      <button
        className={styles.casilla}
        role="checkbox"
        aria-checked={idea.hecha}
        aria-label={`Hecha: ${titulo}`}
        onClick={() => cambiarIdea(idea.id, { hecha: !idea.hecha })}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
          strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 13l4.5 4.5L19 6.5" />
        </svg>
      </button>
      {!idea.hecha && <Tijeras className={styles.tijeras} />}
      <Link to={`/ideas/idea/${idea.id}`} className={styles.enlace}>
        <h3 className={styles.titulo}>
          {idea.fijada && (
            <svg className={styles.chincheta} viewBox="0 0 24 24" width="16" height="16" fill="currentColor" role="img" aria-label="Fijada">
              <path d="M8 3h8v2l-1.5 1v5l3 3v2h-4.7L12 22l-.8-6H6.5v-2l3-3V6L8 5z" />
            </svg>
          )}
          {titulo}
        </h3>
        {idea.texto && <p className={styles.texto}>{idea.texto}</p>}
        {carpeta && <p className={styles.carpeta}>{carpeta}</p>}
      </Link>
    </article>
  );
}
