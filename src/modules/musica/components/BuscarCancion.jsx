// Buscador de canciones por nombre (catálogo de Apple / iTunes): se escribe el título o el
// artista y, al tocar un resultado, la canción se guarda en "Por escuchar" con su portada
import { useEffect, useState } from 'react';
import { buscarCanciones, guardarBuscada } from '../data.js';
import musica from '../musica.module.css';
import styles from './BuscarCancion.module.css';

export default function BuscarCancion({ alGuardar }) {
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState(null); // null: sin buscar; []: nada encontrado
  const [buscando, setBuscando] = useState(false);
  const [guardadas, setGuardadas] = useState(() => new Set()); // urls ya guardadas en esta búsqueda

  // Busca 400 ms después de dejar de escribir (para no pedir una búsqueda por letra)
  useEffect(() => {
    const q = texto.trim();
    if (q.length < 2) {
      setResultados(null);
      return;
    }
    let cancelado = false;
    setBuscando(true);
    const t = setTimeout(async () => {
      const r = await buscarCanciones(q);
      if (cancelado) return;
      setResultados(r);
      setBuscando(false);
    }, 400);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [texto]);

  const elegir = async (r) => {
    const res = await guardarBuscada(r);
    setGuardadas((g) => new Set(g).add(r.url));
    alGuardar(res.repetida ? { repetida: res.repetida } : { titulo: r.titulo });
  };

  return (
    <div className={styles.buscar}>
      <input
        className={musica.campo}
        type="search"
        enterKeyHint="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar canción o artista"
        aria-label="Buscar canción"
        autoComplete="off"
      />

      {texto.trim().length >= 2 && (
        <div className={styles.resultados} aria-live="polite">
          {buscando && !resultados && <p className={styles.estado}>Buscando…</p>}
          {resultados?.length === 0 && !buscando && (
            <p className={styles.estado}>No he encontrado nada (o no hay conexión).</p>
          )}
          {resultados?.length > 0 && (
            <ul className={styles.lista}>
              {resultados.map((r) => {
                const hecha = guardadas.has(r.url);
                return (
                  <li key={r.url}>
                    <button className={styles.resultado} onClick={() => elegir(r)} disabled={hecha}>
                      {r.portada ? <img src={r.portada} alt="" loading="lazy" /> : <span className={styles.sinPortada} />}
                      <span className={styles.textos}>
                        <span className={styles.titulo}>{r.titulo}</span>
                        <span className={styles.artista}>{r.artista}</span>
                      </span>
                      <span className={`${styles.anadir} ${hecha ? styles.anadida : ''}`} aria-hidden="true">
                        {hecha ? '✓' : '+'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button className={styles.cerrar} onClick={() => setTexto('')}>Cerrar búsqueda</button>
        </div>
      )}
    </div>
  );
}
