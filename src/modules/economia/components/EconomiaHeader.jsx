// Cabecera de Economía: Rimuru (slime) ante el valle de Tempest, con las dos pestañas
import { NavLink } from 'react-router-dom';
import valle from '../assets/tempest-valle.jpg';
import bannerCielo from '../assets/banner-cielo.jpg'; // la del PC
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import styles from './EconomiaHeader.module.css';

export default function EconomiaHeader() {
  return (
    <>
      <header className={styles.cabecera} data-cabecera>
        <FotoCabecera movil={valle} pc={bannerCielo} encuadrePC="50% 72%" className={styles.imagen} />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido} data-titulo>
          <p className={styles.subtitulo}>Tempest · Tesorería</p>
          <h1 className={styles.titulo}>Economía</h1>
        </div>
      </header>
      <nav className={styles.pestanas} aria-label="Secciones de Economía">
        {/* replace: cambiar de pestaña no añade una página al historial, así el gesto de
            volver del iPhone lleva a Inicio y no a la otra pestaña */}
        <NavLink end replace to="/economia" className={({ isActive }) => `${styles.pestana} ${isActive ? styles.activa : ''}`}>
          Gastos
        </NavLink>
        <NavLink replace to="/economia/suscripciones" className={({ isActive }) => `${styles.pestana} ${isActive ? styles.activa : ''}`}>
          Suscripciones
        </NavLink>
      </nav>
    </>
  );
}
