// Música: buscar una canción o pegar un link y ver las canciones por escuchar, las escuchadas y las playlists
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { PLATAFORMAS, alternarEscuchada, cargarLista, contar, guardar, normalizarUrl, plataformaVisible } from '../data.js';
import BuscarCancion from '../components/BuscarCancion.jsx';
import MusicaHeader from '../components/MusicaHeader.jsx';
import Portada from '../components/Portada.jsx';
import rezeSonrisa from '../assets/reze-sonrisa.jpg';
import denjiFlores from '../assets/denji-flores.jpg';
import rezeOjos from '../assets/reze-ojos.jpg';
import musica from '../musica.module.css';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import styles from './ListaPage.module.css';
import useDeslizarPestanas from '../../../shared/useDeslizarPestanas.js';
import { usePegar } from '../../../shared/teclado.js';

const PESTANAS = [
  { id: 'pendiente', nombre: 'Por escuchar' },
  { id: 'escuchada', nombre: 'Escuchadas' },
  { id: 'playlists', nombre: 'Playlists' },
];

const VACIOS = {
  pendiente: { foto: rezeSonrisa, texto: 'No tienes canciones por escuchar. Búscala por su nombre o copia un link de Spotify o YouTube y pulsa «Pegar link».' },
  escuchada: { foto: denjiFlores, texto: 'Aún no has marcado ninguna canción como escuchada.' },
  playlists: { foto: rezeOjos, texto: 'Pega el link de una playlist o un álbum para tenerlo aquí.' },
};

export default function ListaPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const vista = params.get('ver') ?? 'pendiente';
  const lista = useLiveQuery(() => cargarLista(vista), [vista]);
  const cuenta = useLiveQuery(contar);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }

  const cambiarVista = (id) => setParams(id === 'pendiente' ? {} : { ver: id }, { replace: true });
  // Deslizar a los lados cambia de pestaña
  useDeslizarPestanas(PESTANAS.map((p) => p.id), vista, cambiarVista);

  const guardarLink = async (valor) => {
    const url = normalizarUrl(valor);
    if (!url) {
      setAviso({ tipo: 'error', texto: 'Eso no parece un link.' });
      return;
    }
    const r = await guardar(url);
    setTexto('');
    if (r.repetida) {
      setAviso({ tipo: 'error', texto: `Ya la tenías guardada: «${r.repetida.titulo}».` });
      return;
    }
    // Se muestra la pestaña donde ha caído
    cambiarVista(r.tipo === 'playlist' ? 'playlists' : 'pendiente');
    setAviso({ tipo: 'ok', texto: r.tipo === 'playlist' ? '¡Playlist guardada!' : '¡Canción guardada!' });
  };

  // En el PC: Ctrl + V en cualquier parte de la pantalla
  usePegar(guardarLink);

  const pegar = async () => {
    try {
      const copiado = await navigator.clipboard.readText();
      if (copiado) await guardarLink(copiado);
      else setAviso({ tipo: 'error', texto: 'El portapapeles está vacío.' });
    } catch {
      setAviso({ tipo: 'error', texto: 'No se pudo leer el portapapeles: pega el link en el campo.' });
    }
  };

  if (!lista || !cuenta) return null;

  const vacio = VACIOS[vista];

  return (
    <>
      <MusicaHeader>
        <p className={styles.contador}>
          {cuenta.pendiente} por escuchar · {cuenta.playlists} {cuenta.playlists === 1 ? 'playlist' : 'playlists'}
        </p>
      </MusicaHeader>

      <div className={`${styles.pagina} ${styles.conLateral}`} data-pagina="dos">
        <div data-columna="fija">
        {/* Guardar un link (noValidate: se aceptan links sin "https://") */}
        <form
          noValidate
          className={`${musica.panel} ${styles.nuevo}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim()) guardarLink(texto);
          }}
        >
          <button type="button" className={`${musica.boton} ${styles.pegar}`} onClick={pegar}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="8" y="3" width="8" height="4" rx="1" />
              <path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
            </svg>
            Pegar link
          </button>
          <div className={styles.manual}>
            <input
              className={musica.campo}
              type="url"
              inputMode="url"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="…o pégalo aquí"
              aria-label="Link"
              autoComplete="off"
            />
            <button className={musica.secundario} disabled={!texto.trim()}>Guardar</button>
          </div>
          {/* …o buscarla por su nombre */}
          <div className={styles.separador}><span>o búscala</span></div>
          <BuscarCancion
            alGuardar={(r) => {
              if (r.repetida) {
                setAviso({ tipo: 'error', texto: `Ya la tenías guardada: «${r.repetida.titulo}».` });
                return;
              }
              cambiarVista('pendiente');
              setAviso({ tipo: 'ok', texto: `¡«${r.titulo}» guardada!` });
            }}
          />
          {aviso && (
            <p className={`${styles.aviso} ${aviso.tipo === 'error' ? styles.avisoError : ''}`} role="status">
              {aviso.texto}
            </p>
          )}
        </form>

        </div>

        <div data-columna>
        {/* Pestañas */}
        <div className={styles.pestanas} role="tablist" aria-label="Lista">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={vista === p.id}
              className={`${styles.pestana} ${vista === p.id ? styles.pestanaActiva : ''}`}
              onClick={() => cambiarVista(p.id)}
            >
              {p.nombre}
              <span className={styles.numero}>
                {p.id === 'playlists' ? cuenta.playlists : cuenta[p.id]}
              </span>
            </button>
          ))}
        </div>

        {lista.length === 0 ? (
          <div className={styles.vacio}>
            <img src={vacio.foto} alt="" />
            <p>{vacio.texto}</p>
          </div>
        ) : vista === 'playlists' ? (
          // Playlists: cuadrícula de carátulas
          <ul className={styles.playlists}>
            {lista.map((c) => (
              <li key={c.id}>
                <Link to={`ficha/${c.id}`} className={styles.playlist}>
                  <Portada cancion={c} tamano={170} vinilo={false} />
                  <span className={styles.playlistTitulo}>{c.titulo}</span>
                  <span className={styles.plataforma} style={{ '--color': PLATAFORMAS[c.plataforma].color }}>
                    <LogoServicio nombre={PLATAFORMAS[c.plataforma].nombre} tamano={12} suelto />
                    {PLATAFORMAS[c.plataforma].nombre}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          // Canciones: filas con vinilo y botón para marcar como escuchada
          <ul className={styles.canciones}>
            {lista.map((c) => (
              <li key={c.id} className={styles.fila}>
                <button className={styles.abrirFila} onClick={() => navigate(`ficha/${c.id}`)}>
                  <Portada cancion={c} tamano={56} />
                  <span className={styles.textos}>
                    <span className={styles.titulo}>{c.titulo}</span>
                    <span className={styles.artista}>
                      <LogoServicio nombre={PLATAFORMAS[plataformaVisible(c)].nombre} tamano={12} suelto alternativa={
                        <span className={styles.punto} style={{ '--color': PLATAFORMAS[plataformaVisible(c)].color }} />
                      } />
                      {c.artista || PLATAFORMAS[plataformaVisible(c)].nombre}
                    </span>
                  </span>
                </button>
                <button
                  className={`${styles.check} ${c.estado === 'escuchada' ? styles.checkHecho : ''}`}
                  onClick={() => alternarEscuchada(c)}
                  aria-label={c.estado === 'escuchada' ? `Volver a por escuchar: ${c.titulo}` : `Marcar como escuchada: ${c.titulo}`}
                  aria-pressed={c.estado === 'escuchada'}
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                    strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </div>
    </>
  );
}
