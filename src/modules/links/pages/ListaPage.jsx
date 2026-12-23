// Links pendientes: pegar un link nuevo y ver las cartas por ver, con filtro por categoría
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CATEGORIAS, cargarLinks, contarLinks, guardarLink, normalizarUrl } from '../data.js';
import LinksHeader from '../components/LinksHeader.jsx';
import Carta from '../components/Carta.jsx';
import gonPescando from '../assets/gon-pescando.jpg';
import bannerGonKillua from '../assets/banner-gon-killua.jpg'; // la del PC
import killuaLengua from '../assets/killua-lengua.jpg';
import links from '../links.module.css';
import styles from './ListaPage.module.css';
import useDeslizarPestanas from '../../../shared/useDeslizarPestanas.js';
import { usePegar } from '../../../shared/teclado.js';

export default function ListaPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filtro = params.get('cat') ?? 'todas';
  const pendientes = useLiveQuery(() => cargarLinks('pendiente'));
  const cuenta = useLiveQuery(contarLinks);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }
  // Deslizar a los lados cambia de categoría (solo entre las que tienen cartas)
  useDeslizarPestanas(
    ['todas', ...CATEGORIAS.filter((c) => pendientes?.some((l) => l.categoria === c.id)).map((c) => c.id)],
    filtro,
    (id) => setParams(id === 'todas' ? {} : { cat: id }, { replace: true }),
  );

  const guardar = async (valor) => {
    const url = normalizarUrl(valor);
    if (!url) {
      setAviso({ tipo: 'error', texto: 'Eso no parece un link.' });
      return;
    }
    const r = await guardarLink(url);
    setTexto('');
    if (r.repetida) {
      setAviso({
        tipo: 'error',
        texto: `Ya tenías este link: carta nº ${String(r.repetida.numero).padStart(3, '0')}${r.repetida.estado === 'vista' ? ' (en el Libro)' : ''}.`,
      });
    } else {
      setAviso({ tipo: 'ok', texto: '¡Carta nueva guardada!' });
    }
  };

  // En el PC: Ctrl + V en cualquier parte de la pantalla
  usePegar(guardar);

  // Lee el portapapeles (en el iPhone sale el botón "Pegar" del sistema para permitirlo)
  const pegar = async () => {
    try {
      const copiado = await navigator.clipboard.readText();
      if (copiado) await guardar(copiado);
      else setAviso({ tipo: 'error', texto: 'El portapapeles está vacío.' });
    } catch {
      setAviso({ tipo: 'error', texto: 'No se pudo leer el portapapeles: pega el link en el campo.' });
    }
  };

  if (!pendientes || !cuenta) return null;

  // Solo se muestran los filtros de categorías que tienen alguna carta
  const usadas = CATEGORIAS.filter((c) => pendientes.some((l) => l.categoria === c.id));
  const visibles = filtro === 'todas' ? pendientes : pendientes.filter((l) => l.categoria === filtro);

  return (
    <>
      <LinksHeader imagen={gonPescando} encuadre="50% 40%" imagenPC={bannerGonKillua} encuadrePC="50% 80%" titulo="Links" subtitulo="Greed Island">
        <p className={styles.contador}>
          {cuenta.pendientes} {cuenta.pendientes === 1 ? 'carta' : 'cartas'} por ver ·{' '}
          <Link to="libro" className={styles.enlaceLibro}>Libro: {cuenta.vistas}</Link>
        </p>
      </LinksHeader>

      <div className={`${styles.pagina} ${styles.conLateral}`} data-pagina="dos">
        <div data-columna="fija">
        {/* Guardar un link */}
        {/* noValidate: aceptamos links sin "https://" (los completa normalizarUrl) */}
        <form
          noValidate
          className={`${links.papel} ${styles.nuevo}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim()) guardar(texto);
          }}
        >
          <p className={styles.nuevoTitulo}>Nueva carta</p>
          <button type="button" className={`${links.boton} ${styles.pegar}`} onClick={pegar}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="8" y="3" width="8" height="4" rx="1" />
              <path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
            </svg>
            Pegar link
          </button>
          <div className={styles.manual}>
            <input
              className={links.campo}
              type="url"
              inputMode="url"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="…o pégalo aquí"
              aria-label="Link"
              autoComplete="off"
            />
            <button className={links.secundario} disabled={!texto.trim()}>Guardar</button>
          </div>
          {aviso && (
            <p className={`${styles.aviso} ${aviso.tipo === 'error' ? styles.avisoError : ''}`} role="status">
              {aviso.texto}
            </p>
          )}
        </form>

        </div>

        <div data-columna>
        {/* Filtro por categoría */}
        {usadas.length > 1 && (
          <div className={styles.filtros} role="tablist" aria-label="Categoría">
            {[{ id: 'todas', nombre: 'Todas', color: '#e9f3e6' }, ...usadas].map((c) => (
              <button
                key={c.id}
                role="tab"
                aria-selected={filtro === c.id}
                className={`${styles.filtro} ${filtro === c.id ? styles.filtroActivo : ''}`}
                style={{ '--color': c.color }}
                onClick={() => setParams(c.id === 'todas' ? {} : { cat: c.id }, { replace: true })}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        )}

        {/* Cartas pendientes */}
        {pendientes.length === 0 ? (
          <div className={styles.vacio}>
            <img src={killuaLengua} alt="" />
            <p>No tienes cartas por ver. Copia un link y pulsa «Pegar link».</p>
          </div>
        ) : (
          <ul className={styles.cartas}>
            {visibles.map((l) => (
              <li key={l.id}>
                <Carta link={l} onClick={() => navigate(`carta/${l.id}`)} />
              </li>
            ))}
          </ul>
        )}
        </div>
      </div>
    </>
  );
}
