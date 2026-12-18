// Cabecera de Economía: Rimuru (slime) ante el valle de Tempest, con las dos pestañas
import { NavLink } from 'react-router-dom';
import valle from '../assets/tempest-valle.jpg';
import styles from './EconomiaHeader.module.css';

export default function EconomiaHeader() {
  return (
    <>
      <header className={styles.cabecera}>
        <img className={styles.imagen} src={valle} alt="" />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido}>
          <p className={styles.subtitulo}>Tempest · Tesorería</p>
          <h1 className={styles.titulo}>Economía</h1>
        </div>
      </header>
      <nav className={styles.pestanas} aria-label="Secciones de Economía">
        <NavLink end to="/economia" className={({ isActive }) => `${styles.pestana} ${isActive ? styles.activa : ''}`}>
          Gastos
        </NavLink>
        <NavLink to="/economia/suscripciones" className={({ isActive }) => `${styles.pestana} ${isActive ? styles.activa : ''}`}>
          Suscripciones
        </NavLink>
      </nav>
    </>
  );
}
