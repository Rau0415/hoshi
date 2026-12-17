// Estado vacío decorado con una de las fotos de ambiente
import { VACIOS } from '../fotos.js';
import anime from '../anime.module.css';
import styles from './Vacio.module.css';

export default function Vacio({ tipo, children }) {
  const v = VACIOS[tipo] ?? VACIOS.busqueda;
  return (
    <div className={`${anime.vidrio} ${styles.vacio}`}>
      <img className={styles.foto} src={v.src} style={{ objectPosition: v.encuadre }} alt="" />
      <p className={styles.texto}>{children ?? v.texto}</p>
    </div>
  );
}
