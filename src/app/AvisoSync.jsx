// Aviso de que la sincronización con el PC ha ido bien: baja una cápsula, una estrella fugaz
// la cruza y se enciende la estrella de Hoshi. Se va solo y no tapa ni bloquea nada.
import { useEffect, useState } from 'react';
import { alSincronizar } from '../sync/engine.js';
import styles from './AvisoSync.module.css';

const DURA = 3200; // ms; el mismo tiempo que la animación del CSS

function detalle({ recibidos, enviados }) {
  const partes = [];
  if (recibidos) partes.push(`${recibidos} ${recibidos === 1 ? 'recibido' : 'recibidos'}`);
  if (enviados) partes.push(`${enviados} ${enviados === 1 ? 'enviado' : 'enviados'}`);
  return partes.length ? partes.join(' · ') : 'Todo al día';
}

export default function AvisoSync() {
  const [aviso, setAviso] = useState(null);

  // La clave cambia en cada aviso: si llega otro con uno en pantalla, la animación empieza de nuevo
  useEffect(() => alSincronizar((r) => setAviso({ clave: Date.now(), texto: detalle(r) })), []);

  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(null), DURA);
    return () => clearTimeout(reloj);
  }, [aviso]);

  return (
    // El contenedor siempre está: así los lectores de pantalla anuncian lo que aparece dentro
    <div className={styles.zona} role="status">
      {aviso && (
        <div key={aviso.clave} className={styles.capsula}>
          <span className={styles.estela} aria-hidden="true" />
          <svg className={styles.estrella} viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <path d="M12 1.8l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.1 5.8 20.8l1.6-7L2 9.1l7.1-.7z" />
          </svg>
          <span className={styles.textos}>
            <strong>Sincronizado</strong>
            <span>{aviso.texto}</span>
          </span>
        </div>
      )}
    </div>
  );
}
