// Animación de logro: una página de manga con viñetas que se "dibujan"
// una tras otra. Las de imagen son recortes de las fotos del usuario y
// la última (a todo el ancho) cuenta el logro.
// Solo se cierra con la X (no se cierra sola).
import cabecera from '../assets/cabecera.jpg';
import miradaPanoramica from '../assets/vineta-mirada-panoramica.jpg';
import cuernosKanji from '../assets/vineta-cuernos-kanji.jpg';
import sonrisaGarra from '../assets/vineta-sonrisa-garra.jpg';
import styles from './Celebracion.module.css';

// Viñetas de imagen, en orden de aparición.
// Para añadir una foto nueva: importarla arriba y añadir aquí una entrada con
//   imagen: la foto importada
//   zoom: cuánto se amplía (porcentaje de background-size; 100% = la foto entera)
//   encuadre: qué zona se ve (background-position: horizontal y vertical en %)
//   ancha: true si debe ocupar las dos columnas
// Orden de "lectura": apertura panorámica → dos viñetas de acción → la mirada
// y el remate con la lente "LUCK : 1%." → el logro.
const VINETAS = [
  { imagen: miradaPanoramica, zoom: 'cover', encuadre: 'center', ancha: true }, // apertura: ojos rojos
  { imagen: cuernosKanji, zoom: '150%', encuadre: '50% 85%' }, // cuernos y kanji
  { imagen: sonrisaGarra, zoom: '125%', encuadre: '100% 0%' }, // sonrisa y garra
  { imagen: cabecera, zoom: '300%', encuadre: '92% 37%' }, // la mirada
  { imagen: cabecera, zoom: '220%', encuadre: '48% 88%', etiqueta: 'Luck: 1%' }, // la lente con el lema
];

const PASO = 300; // ms entre una viñeta y la siguiente

export default function Celebracion({ logros, onCerrar }) {
  return (
    <div className={styles.capa} role="alertdialog" aria-label="Logro conseguido">
      <div className={styles.pagina}>
        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
            strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {VINETAS.map((v, i) => (
          <div
            key={i}
            className={`${styles.vineta} ${styles.foto} ${v.ancha ? styles.ancha : ''}`}
            style={{
              backgroundImage: `url(${v.imagen})`,
              backgroundSize: v.zoom,
              backgroundPosition: v.encuadre,
              animationDelay: `${200 + i * PASO}ms`,
            }}
            role={v.etiqueta ? 'img' : undefined}
            aria-label={v.etiqueta}
            aria-hidden={v.etiqueta ? undefined : true}
          />
        ))}

        {/* Viñeta final con el logro: aparece después de todas las de imagen */}
        <div
          className={`${styles.vineta} ${styles.logro}`}
          style={{ animationDelay: `${200 + VINETAS.length * PASO}ms` }}
        >
          {logros.map((texto) => (
            <p key={texto} className={styles.texto}>{texto}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
