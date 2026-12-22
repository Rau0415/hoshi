// Ficha de una carta: verla en grande, abrir el link, editar el título,
// marcarla como vista (pasa al Libro), devolverla a pendientes o borrarla.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CATEGORIAS, borrarLink, cambiarCategoria, cambiarTitulo, cargarLink, completarDatos, devolverPendiente, marcarVista,
} from '../data.js';
import Carta from '../components/Carta.jsx';
import CartaConseguida from '../components/CartaConseguida.jsx';
import links from '../links.module.css';
import styles from './CartaPage.module.css';

export default function CartaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const link = useLiveQuery(() => cargarLink(Number(id)), [id]);
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [conseguida, setConseguida] = useState(null); // carta recién conseguida (animación)
  const [buscando, setBuscando] = useState(false);

  if (link === undefined && !conseguida) return null;
  if (!link && !conseguida) {
    return (
      <div className={styles.pagina} data-pagina="ficha">
        <p className={links.muted}>Esta carta ya no existe.</p>
        <button className={links.secundario} onClick={() => navigate('/links')}>Volver</button>
      </div>
    );
  }

  const vista = link?.estado === 'vista';

  const guardarTitulo = async () => {
    if (titulo.trim()) await cambiarTitulo(link.id, titulo);
    setEditando(false);
  };

  const conseguir = async () => {
    setConseguida(link);
    await marcarVista(link.id);
  };

  const borrar = async () => {
    if (!window.confirm(`¿Borrar la carta nº ${link.numero}? No se puede deshacer.`)) return;
    await borrarLink(link.id);
    navigate(vista ? '/links/libro' : '/links', { replace: true });
  };

  // Vuelve a pedir el título y la miniatura (si al guardar no había conexión)
  const reintentar = async () => {
    setBuscando(true);
    const ok = await completarDatos(link.id, link.url);
    setBuscando(false);
    if (!ok) window.alert('No se han podido obtener los datos de este link.');
  };

  return (
    <div className={styles.pagina} data-pagina="ficha">
      <button className={styles.volver} onClick={() => navigate(-1)} aria-label="Volver">
        ‹ {vista ? 'Libro' : 'Cartas'}
      </button>

      {link && (
        <>
          <div className={styles.carta}>
            <Carta link={link} grande conseguida={vista} />
          </div>

          {/* Acción principal: abrir el link (en el iPhone abre la app que toque) */}
          <a className={`${links.boton} ${styles.abrir}`} href={link.url} target="_blank" rel="noopener noreferrer">
            Abrir link
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
          </a>

          {vista ? (
            <button className={links.secundario} onClick={() => devolverPendiente(link.id)}>
              Devolver a pendientes
            </button>
          ) : (
            <button className={`${links.secundario} ${styles.conseguir}`} onClick={conseguir}>
              ✓ Ya lo he visto: al Libro
            </button>
          )}

          {/* Editar el título */}
          {editando ? (
            <form
              className={styles.editar}
              onSubmit={(e) => {
                e.preventDefault();
                guardarTitulo();
              }}
            >
              <input
                className={links.campo}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                aria-label="Título"
                autoFocus
              />
              <div className={styles.fila}>
                <button type="button" className={links.secundario} onClick={() => setEditando(false)}>Cancelar</button>
                <button className={links.boton}>Guardar</button>
              </div>
            </form>
          ) : (
            <div className={styles.fila}>
              <button
                className={links.secundario}
                onClick={() => {
                  setTitulo(link.titulo);
                  setEditando(true);
                }}
              >
                Editar título
              </button>
              {!link.imagen && (
                <button className={links.secundario} onClick={reintentar} disabled={buscando}>
                  {buscando ? 'Buscando…' : 'Buscar datos'}
                </button>
              )}
            </div>
          )}

          {/* Categoría: se puede cambiar si la automática no acierta (p. ej. Tiendas ↔ Wish list) */}
          <div className={styles.categorias} role="radiogroup" aria-label="Categoría">
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={link.categoria === c.id}
                className={`${styles.categoria} ${link.categoria === c.id ? styles.categoriaActiva : ''}`}
                style={{ '--color': c.color }}
                onClick={() => cambiarCategoria(link.id, c.id)}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          <p className={styles.url}>{link.url}</p>

          <button className={`${links.secundario} ${links.peligro}`} onClick={borrar}>
            Borrar carta
          </button>
        </>
      )}

      {conseguida && (
        <CartaConseguida
          link={conseguida}
          onCerrar={() => {
            setConseguida(null);
            navigate('/links', { replace: true });
          }}
        />
      )}
    </div>
  );
}
