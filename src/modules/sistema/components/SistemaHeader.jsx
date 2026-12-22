// Cabecera del apartado Sistema: Jinwoo con las dagas, fundido al azul del Sistema
import dagas from '../assets/jinwoo-dagas.jpg';
import sistema from '../sistema.module.css';
import styles from './SistemaHeader.module.css';

export default function SistemaHeader() {
  return (
    <header className={styles.cabecera} data-cabecera>
      <img data-fondo src={dagas} alt="" />
      <img className={styles.imagen} src={dagas} alt="" />
      <div className={styles.fundido} aria-hidden="true" />
      <div className={styles.contenido} data-titulo>
        <p className={styles.aviso}>[ Has sido elegido como Jugador ]</p>
        <h1 className={`${sistema.brillo} ${styles.titulo}`}>Sistema</h1>
      </div>
    </header>
  );
}
