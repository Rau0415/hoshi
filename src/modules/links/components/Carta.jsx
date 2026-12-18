// Carta de Greed Island: un link guardado.
// Marco negro, cabecera con número, nombre y código de categoría, ilustración
// (la miniatura del link o, si no hay, Killua) y caja de texto con borde de textura.
// Todo se mide en "em": la misma carta sirve en pequeño (lista) y en grande (detalle).
import { useState } from 'react';
import { categoriaPorId } from '../data.js';
import killua from '../assets/killua-99.jpg';
import styles from './Carta.module.css';

export default function Carta({ link, grande = false, onClick, conseguida = false }) {
  const categoria = categoriaPorId(link.categoria);
  const [fallo, setFallo] = useState(false);
  const imagen = link.imagen && !fallo ? link.imagen : null;
  const Etiqueta = onClick ? 'button' : 'div';

  return (
    <Etiqueta
      className={`${styles.carta} ${grande ? styles.grande : ''} ${conseguida ? styles.conseguida : ''}`}
      style={{ '--categoria': categoria.color }}
      onClick={onClick}
      aria-label={onClick ? `Carta ${link.numero}: ${link.titulo}` : undefined}
    >
      {/* Cabecera: número · nombre · código */}
      <div className={styles.cabecera}>
        <span className={`${styles.caja} ${styles.numero}`}>{String(link.numero).padStart(3, '0')}</span>
        <span className={`${styles.caja} ${styles.nombre}`}>
          <span className={styles.nombreTexto}>{link.titulo}</span>
        </span>
        <span className={`${styles.caja} ${styles.codigo}`}>{categoria.codigo}</span>
      </div>

      {/* Ilustración */}
      <div className={styles.ilustracion}>
        {imagen ? (
          <img src={imagen} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFallo(true)} />
        ) : (
          <img src={killua} alt="" className={styles.sinImagen} />
        )}
      </div>

      {/* Caja de texto con el borde de textura del color de la categoría */}
      <div className={styles.marcoTexto}>
        <div className={styles.texto}>
          {grande ? (
            <>
              <p className={styles.tituloLargo}>{link.titulo}</p>
              {link.descripcion && <p className={styles.descripcion}>{link.descripcion}</p>}
            </>
          ) : (
            <p className={styles.dominio}>{link.dominio}</p>
          )}
          <span className={styles.sello}>{categoria.nombre}</span>
        </div>
      </div>

      <div className={styles.pie}>
        <span>©{link.dominio}</span>
        <span>{conseguida ? 'CONSEGUIDA' : 'HOSHI'}</span>
      </div>
    </Etiqueta>
  );
}
