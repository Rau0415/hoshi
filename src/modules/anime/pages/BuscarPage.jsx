// Buscador: consulta AniList y permite añadir un anime a la lista
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import BackButton from '../../../shared/BackButton.jsx';
import Vacio from '../components/Vacio.jsx';
import { buscarAnimes } from '../anilist.js';
import { anadirAnime } from '../data.js';
import { db } from '../../../db/db.js';
import { textoEmision } from '../formato.js';
import anime from '../anime.module.css';
import styles from './BuscarPage.module.css';

export default function BuscarPage() {
  const navigate = useNavigate();
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState(null); // null = aún no se ha buscado
  const [error, setError] = useState('');
  const [buscando, setBuscando] = useState(false);

  // ids de AniList que ya están en la lista (para marcar "Ya en tu lista")
  const enLista = useLiveQuery(async () => {
    const todos = await db.animes.toArray();
    return new Map(todos.map((a) => [a.anilistId, a.id]));
  }, []);

  // Busca 400 ms después de dejar de escribir (así no se hace una petición por letra)
  useEffect(() => {
    const q = texto.trim();
    if (q.length < 2) {
      setResultados(null);
      setError('');
      return;
    }
    let cancelado = false;
    const t = setTimeout(async () => {
      setBuscando(true);
      try {
        const r = await buscarAnimes(q);
        if (!cancelado) {
          setResultados(r);
          setError('');
        }
      } catch (e) {
        if (!cancelado) setError(navigator.onLine ? e.message : 'Sin conexión: buscar necesita internet.');
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 400);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [texto]);

  const anadir = async (media, estado) => {
    const id = await anadirAnime(media, estado);
    navigate(`/anime/serie/${id}`, { replace: true });
  };

  return (
    <div className={styles.pagina} data-pagina>
      <div className={styles.barra}>
        <BackButton fallback="/anime" />
        <input
          className={anime.campo}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar en AniList…"
          autoFocus
          enterKeyHint="search"
        />
      </div>

      {buscando && <p className={styles.estado}>Buscando…</p>}
      {error && <p className={styles.error}>{error}</p>}

      {resultados === null && !error && <Vacio tipo="busqueda" />}
      {resultados?.length === 0 && !buscando && <Vacio tipo="busqueda">No hay resultados para «{texto}».</Vacio>}

      {resultados?.length > 0 && (
        <ul className={styles.lista}>
          {resultados.map((m) => {
            const idLocal = enLista?.get(m.id);
            return (
              <li key={m.id} className={`${anime.vidrio} ${styles.resultado}`}>
                <img className={styles.portada} src={m.coverImage?.large} alt="" loading="lazy" />
                <div className={styles.info}>
                  <h3 className={styles.titulo}>{m.title.english || m.title.romaji}</h3>
                  <p className={styles.meta}>
                    {[m.seasonYear, m.format?.replace('_', ' '), m.episodes && `${m.episodes} eps.`, textoEmision(m.status)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {idLocal ? (
                    <button className={anime.botonVidrio} onClick={() => navigate(`/anime/serie/${idLocal}`)}>
                      Ya en tu lista →
                    </button>
                  ) : (
                    <div className={styles.acciones}>
                      <button className={anime.boton} onClick={() => anadir(m, 'viendo')}>
                        Viendo
                      </button>
                      <button className={anime.botonVidrio} onClick={() => anadir(m, 'pendiente')}>
                        Pendiente
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
