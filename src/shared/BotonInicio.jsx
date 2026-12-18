// Botón de estrella (☆) para volver a Inicio desde cualquier apartado.
// Sustituye a la barra inferior: va fijo arriba a la izquierda.
import { Link } from 'react-router-dom';
import styles from './BotonInicio.module.css';

export default function BotonInicio() {
  return (
    <Link to="/" className={styles.boton} aria-label="Volver a Inicio">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.3L12 17.1l-5.7 3.1 1.2-6.3-4.7-4.4 6.4-.8z" />
      </svg>
    </Link>
  );
}
