// Pantalla principal de Anime: "Mi lista", filtrada por estado
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import AnimeHeader from '../components/AnimeHeader.jsx';
import Portada from '../components/Portada.jsx';
import Vacio from '../components/Vacio.jsx';
import { ESTADOS, cargarAnimes, hayNuevo, sumarEpisodio } from '../data.js';
import { porcentaje, textoProgreso, textoProximo } from '../formato.js';
import anime from '../anime.module.css';
import styles from './ListaPage.module.css';
import useDeslizarPestanas from '../../../shared/useDeslizarPestanas.js';

export default function ListaPage() {
  const animes = useLiveQuery(cargarAnimes);
  // El filtro va en la URL (?estado=…) para que al volver de una ficha siga igual
  const [params, setParams] = useSearchParams();
  const estado = params.get('estado') ?? 'viendo';
  // Deslizar a los lados pasa al estado siguiente o anterior
  useDeslizarPestanas(ESTADOS.map((e) => e.id), estado, (id) => setParams({ estado: id }, { replace: true }));

  if (!animes) return <AnimeHeader />;

  const cuenta = (id) => animes.filter((a) => a.estado === id).length;
  const nuevos = animes.filter(hayNuevo);
  const visibles = animes.filter((a) => a.estado === estado);

  return (
    <>
      <AnimeHeader>
        <p className={styles.resumen}>
          {animes.length} series · {cuenta('terminado')} terminadas
        </p>
      </AnimeHeader>

      <div className={styles.pagina} data-pagina>
        <Link to="buscar" className={`${anime.boton} ${styles.anadir}`}>
          + Añadir anime
        </Link>

        {/* Series que llevas al día y tienen un capítulo nuevo */}
        {nuevos.length > 0 && (
          <section className={`${anime.vidrio} ${styles.nuevos}`}>
            <h2 className={styles.nuevosTitulo}>
              <span className={anime.nuevo}>Nuevo</span> Episodios por ver
            </h2>
            {nuevos.map((a) => (
              <Tarjeta key={a.id} anime={a} />
            ))}
          </section>
        )}

        {/* Filtro por estado, desplazable en horizontal */}
        <nav className={styles.filtros} aria-label="Filtrar por estado">
          {ESTADOS.map((e) => (
            <button
              key={e.id}
              className={`${styles.filtro} ${e.id === estado ? styles.activo : ''}`}
              aria-pressed={e.id === estado}
              onClick={() => setParams({ estado: e.id }, { replace: true })}
            >
              {e.nombre} <span className={styles.contador}>{cuenta(e.id)}</span>
            </button>
          ))}
        </nav>

        {visibles.length === 0 ? (
          <Vacio tipo={estado} />
        ) : (
          <ul className={styles.lista}>
            {visibles.map((a, i) => (
              <li key={a.id} style={{ '--i': Math.min(i, 12) }}>
                <Tarjeta anime={a} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Tarjeta({ anime: a }) {
  const proximo = textoProximo(a);
  // Sin +1 en series terminadas/abandonadas, en el último episodio o en temporadas sin estrenar
  const puedeSumar =
    ['viendo', 'aldia', 'pendiente'].includes(a.estado) &&
    a.emision !== 'NOT_YET_RELEASED' &&
    (a.episodios == null || a.progreso < a.episodios);

  return (
    <article className={`${anime.vidrio} ${styles.tarjeta}`}>
      <Link to={`serie/${a.id}`} className={styles.enlace}>
        <Portada anime={a} className={styles.portada} />
        <div className={styles.info}>
          <h3 className={styles.titulo}>{a.titulo}</h3>
          <p className={styles.progreso}>
            {textoProgreso(a)}
            {hayNuevo(a) && <span className={anime.nuevo}>Nuevo</span>}
          </p>
          <div className={anime.barra}>
            <div className={anime.barraRelleno} style={{ width: `${porcentaje(a)}%` }} />
          </div>
          {proximo && <p className={styles.proximo}>{proximo}</p>}
        </div>
      </Link>
      {puedeSumar && (
        <button
          className={styles.mas}
          onClick={() => sumarEpisodio(a.id)}
          aria-label={`Sumar un episodio a ${a.titulo}`}
        >
          +1
        </button>
      )}
    </article>
  );
}
