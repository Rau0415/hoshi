// Emblema de Hoshi: el zorro celeste volando dentro del aro de runas (imágenes del usuario).
// El aro gira muy despacio y el zorro flota; con "reducir movimiento" se quedan quietos.
import aro from './assets/logo-aro.webp';
import zorro from './assets/logo-zorro.webp';
import styles from './LogoHoshi.module.css';

export { default as letras } from './assets/logo-letras.webp';

export default function LogoHoshi({ className = '' }) {
  return (
    <span className={`${styles.emblema} ${className}`} aria-hidden="true">
      <img className={styles.aro} src={aro} alt="" draggable="false" />
      <img className={styles.zorro} src={zorro} alt="" draggable="false" />
    </span>
  );
}
