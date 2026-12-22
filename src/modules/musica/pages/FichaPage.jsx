// Ficha de una canción o playlist: abrirla, compartirla (AirDrop o QR),
// marcarla como escuchada, editar título y artista, o borrarla.
// En las playlists se ve además el reproductor oficial con sus canciones.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  PLATAFORMAS, alternarEscuchada, borrar, cargarCancion, completarDatos, editar, guardarLinkSpotify,
  linkSpotify, plataformaVisible, reproductorDe,
} from '../data.js';
import Portada from '../components/Portada.jsx';
import Compartir from '../components/Compartir.jsx';
import musica from '../musica.module.css';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import styles from './FichaPage.module.css';

export default function FichaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const c = useLiveQuery(() => cargarCancion(Number(id)), [id]);
  const [editando, setEditando] = useState(null); // { titulo, artista } mientras se edita
  const [buscando, setBuscando] = useState(false);
  const [linkSp, setLinkSp] = useState(''); // link de Spotify que se está pegando
  const [avisoSp, setAvisoSp] = useState(null);

  if (c === undefined) return null;
  if (!c) {
    return (
      <div className={styles.pagina} data-pagina="ficha">
        <p className={musica.muted}>Esta canción ya no existe.</p>
        <button className={musica.secundario} onClick={() => navigate('/musica')}>Volver</button>
      </div>
    );
  }

  const plataforma = PLATAFORMAS[plataformaVisible(c)];
  // Canción encontrada con el buscador (catálogo de Apple): se abre en Spotify con su búsqueda
  // hasta que se pegue su link de Spotify
  const buscada = c.tipo === 'cancion' && c.plataforma === 'apple' && 'spotifyUrl' in c;
  const esPlaylist = c.tipo === 'playlist';
  const reproductor = esPlaylist ? reproductorDe(c) : null;
  const escuchada = c.estado === 'escuchada';

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (editando.titulo.trim()) await editar(c.id, editando);
    setEditando(null);
  };

  const quitar = async () => {
    if (!window.confirm(`¿Borrar «${c.titulo}»? No se puede deshacer.`)) return;
    await borrar(c.id);
    navigate(-1);
  };

  const reintentar = async () => {
    setBuscando(true);
    const ok = await completarDatos(c.id);
    setBuscando(false);
    if (!ok) window.alert('No se han podido obtener los datos de este link.');
  };

  return (
    <div className={styles.pagina} data-pagina="ficha">
      <button className={styles.volver} onClick={() => navigate(-1)}>‹ Música</button>

      {/* Portada grande; en las canciones el vinilo gira */}
      <div className={styles.portada}>
        <Portada cancion={c} tamano={esPlaylist ? 220 : 190} vinilo={!esPlaylist} girando />
      </div>

      {editando ? (
        <form className={styles.editar} onSubmit={guardarEdicion}>
          <input
            className={musica.campo}
            value={editando.titulo}
            onChange={(e) => setEditando({ ...editando, titulo: e.target.value })}
            aria-label="Título"
            placeholder="Título"
            autoFocus
          />
          {!esPlaylist && (
            <input
              className={musica.campo}
              value={editando.artista}
              onChange={(e) => setEditando({ ...editando, artista: e.target.value })}
              aria-label="Artista"
              placeholder="Artista"
            />
          )}
          <div className={styles.fila}>
            <button type="button" className={musica.secundario} onClick={() => setEditando(null)}>Cancelar</button>
            <button className={musica.boton}>Guardar</button>
          </div>
        </form>
      ) : (
        <button
          className={styles.cabecera}
          onClick={() => setEditando({ titulo: c.titulo, artista: c.artista ?? '' })}
          aria-label="Editar título y artista"
        >
          <span className={`${musica.titulo} ${styles.titulo}`}>{c.titulo}</span>
          <span className={styles.artista}>
            {esPlaylist ? 'Playlist' : c.artista || 'Toca para añadir el artista'}
            {' · '}
            <span style={{ color: plataforma.color }}>{plataforma.nombre}</span>
          </span>
        </button>
      )}

      <a className={`${musica.boton} ${styles.abrir}`} href={buscada ? linkSpotify(c) : c.url} target="_blank" rel="noopener noreferrer">
        <LogoServicio nombre={buscada ? 'Spotify' : plataforma.nombre} tamano={20} suelto color="currentColor" />
        Abrir en {buscada ? 'Spotify' : plataforma.nombre}
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </svg>
      </a>

      {/* Canción buscada: también en Apple Music, y su link de Spotify para abrirla directa */}
      {buscada && (
        <>
          <a className={musica.secundario} href={c.url} target="_blank" rel="noopener noreferrer">
            Abrir en Apple Music
          </a>
          {!c.spotifyUrl && (
            <form
              noValidate
              className={styles.linkSpotify}
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await guardarLinkSpotify(c.id, linkSp);
                setAvisoSp(ok ? null : 'Eso no es un link de Spotify.');
                if (ok) setLinkSp('');
              }}
            >
              <p className={styles.nota}>
                «Abrir en Spotify» busca la canción allí. Si pegas su link de Spotify, se abrirá y compartirá directamente.
              </p>
              <div className={styles.fila}>
                <input
                  className={musica.campo}
                  type="url"
                  inputMode="url"
                  value={linkSp}
                  onChange={(e) => setLinkSp(e.target.value)}
                  placeholder="Link de Spotify"
                  aria-label="Link de Spotify"
                  autoComplete="off"
                />
                <button className={musica.secundario} disabled={!linkSp.trim()}>Guardar</button>
              </div>
              {avisoSp && <p className={styles.error}>{avisoSp}</p>}
            </form>
          )}
        </>
      )}

      {!esPlaylist && (
        <button
          className={`${musica.secundario} ${escuchada ? styles.escuchada : ''}`}
          onClick={() => alternarEscuchada(c)}
        >
          {escuchada ? '✓ Escuchada · volver a por escuchar' : 'Marcar como escuchada'}
        </button>
      )}

      <Compartir cancion={c} />

      {/* Reproductor oficial de la playlist (necesita conexión) */}
      {reproductor && (
        <iframe
          className={styles.reproductor}
          src={reproductor.src}
          height={reproductor.alto}
          title={`Reproductor de ${c.titulo}`}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      )}

      {!c.portada && (
        <button className={musica.secundario} onClick={reintentar} disabled={buscando}>
          {buscando ? 'Buscando…' : 'Buscar datos otra vez'}
        </button>
      )}

      <p className={styles.url}>{c.url}</p>

      <button className={`${musica.secundario} ${musica.peligro}`} onClick={quitar}>
        Borrar
      </button>
    </div>
  );
}
