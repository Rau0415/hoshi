// Las carpetas como una página de manga: viñetas cortadas en diagonal.
// En el PC van de tres en tres, siempre del mismo tamaño (estirar el dibujo lo pixela), y el hueco
// que sobre en la última fila es una viñeta para crear otra. En el iPhone, una debajo de otra.
import { Link } from 'react-router-dom';
import Dibujo from './Dibujo.jsx';
import styles from './Vinetas.module.css';

const POR_FILA = 3;

const enFilas = (lista) =>
  Array.from({ length: Math.ceil(lista.length / POR_FILA) }, (_, f) => lista.slice(f * POR_FILA, (f + 1) * POR_FILA));

// Cada corte lo comparten dos viñetas, así que las dos tienen que inclinarse igual.
// Los números (0 o 1) dicen qué esquinas se meten hacia dentro; el CSS hace el recorte.
function cortes(i, total, col, ultima, fila) {
  const s = fila % 2; // las filas del PC se inclinan una a cada lado
  const primera = col === 0;
  return {
    // iPhone: borde de arriba (izquierda, derecha) y de abajo (izquierda, derecha)
    '--ai': i === 0 ? 0 : i % 2, '--ad': i === 0 ? 0 : 1 - (i % 2),
    '--bi': i === total - 1 ? 0 : i % 2, '--bd': i === total - 1 ? 0 : 1 - (i % 2),
    // PC: borde izquierdo (arriba, abajo) y derecho (arriba, abajo)
    '--ia': primera ? 0 : 1 - s, '--ib': primera ? 0 : s,
    '--da': ultima ? 0 : s, '--db': ultima ? 0 : 1 - s,
  };
}

export default function Vinetas({ carpetas, onNueva }) {
  let i = 0;
  return (
    <nav className={styles.pagina} aria-label="Carpetas">
      {enFilas(carpetas).map((fila, f) => (
        <div key={f} className={styles.fila}>
          {fila.map((c, col) => (
            <Link
              key={c.a}
              to={c.a}
              className={styles.vineta}
              style={{ '--color': c.color, ...cortes(i++, carpetas.length, col, col === POR_FILA - 1, f) }}
            >
              <span className={styles.dentro}>
                <Dibujo dibujo={c.dibujo} foto={c.foto} className={styles.dibujo} />
                <span className={styles.texto}>
                  <span className={styles.nombre}>{c.nombre}</span>
                  <span className={styles.cuenta}>
                    {c.emoji && <span aria-hidden="true">{c.emoji} </span>}
                    {c.pendientes ? `${c.pendientes} ${c.pendientes === 1 ? 'idea' : 'ideas'}` : 'Sin ideas'}
                  </span>
                </span>
              </span>
            </Link>
          ))}
          {fila.length < POR_FILA && (
            <button
              type="button"
              className={`${styles.vineta} ${styles.nueva}`}
              style={{ flexGrow: POR_FILA - fila.length, ...cortes(0, 1, fila.length, true, f) }}
              onClick={onNueva}
            >
              <span className={styles.dentro}>
                <span className={styles.mas} aria-hidden="true">+</span>
                Nueva carpeta
              </span>
            </button>
          )}
        </div>
      ))}
    </nav>
  );
}
