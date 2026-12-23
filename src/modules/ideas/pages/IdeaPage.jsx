// Una idea: título y texto que se guardan solos mientras se escribe, y sus opciones
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { borrarIdea, cambiarIdea, cargarCarpetas, cargarIdea } from '../data.js';
import Tijeras from '../components/Tijeras.jsx';
import ideas from '../ideas.module.css';
import styles from './IdeaPage.module.css';

const ESPERA = 400; // ms sin escribir antes de guardar

export default function IdeaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const idea = useLiveQuery(() => cargarIdea(Number(id)), [id]);
  const carpetas = useLiveQuery(async () => (await cargarCarpetas()).carpetas);

  if (idea === undefined || !carpetas) return null;
  // 'default' = se entró directamente, sin pantalla anterior dentro de la app
  const volver = () => (location.key !== 'default' ? navigate(-1) : navigate('/ideas', { replace: true }));
  if (!idea) {
    return (
      <div className={ideas.pagina} data-pagina="ficha">
        <button className={ideas.volver} onClick={() => navigate('/ideas')}>‹ Ideas</button>
        <p>Esta idea ya no existe.</p>
      </div>
    );
  }

  const carpeta = carpetas.find((c) => c.syncId === idea.carpeta);
  const borrar = async () => {
    if (!window.confirm(`¿Borrar «${idea.titulo || 'Sin título'}»? No se puede deshacer.`)) return;
    await borrarIdea(idea.id);
    volver();
  };

  return (
    <div className={ideas.pagina} data-pagina="ficha">
      <button className={ideas.volver} onClick={volver}>‹ Volver</button>

      <Hoja key={idea.id} idea={idea} />

      <label className={styles.carpeta}>
        Carpeta
        <select
          className={ideas.campo}
          value={carpeta?.syncId ?? ''}
          onChange={(e) => cambiarIdea(idea.id, { carpeta: e.target.value || null })}
        >
          <option value="">Sin clasificar</option>
          {carpetas.map((c) => <option key={c.id} value={c.syncId}>{c.emoji} {c.nombre}</option>)}
        </select>
      </label>

      <div className={styles.fila}>
        <button className={ideas.secundario} onClick={() => cambiarIdea(idea.id, { fijada: !idea.fijada })}>
          {idea.fijada ? 'Dejar de fijar' : 'Fijar arriba'}
        </button>
        <button className={idea.hecha ? ideas.secundario : ideas.boton} onClick={() => cambiarIdea(idea.id, { hecha: !idea.hecha })}>
          {idea.hecha ? 'Volver a pendientes' : 'Marcar como hecha'}
        </button>
      </div>
      <button className={`${ideas.secundario} ${ideas.peligro}`} onClick={borrar}>Borrar idea</button>
      <p className={styles.fecha}>Apuntada el {format(idea.createdAt, "d 'de' MMMM 'de' yyyy", { locale: es })}</p>
    </div>
  );
}

/** El campo crece con lo escrito (guardando la altura de la página, para que no salte). */
function useCrecer(campo, valor) {
  useLayoutEffect(() => {
    const y = window.scrollY;
    campo.current.style.height = 'auto';
    campo.current.style.height = `${campo.current.scrollHeight}px`;
    if (window.scrollY !== y) window.scrollTo(0, y);
  }, [campo, valor]);
}

/** La hoja donde se escribe. */
function Hoja({ idea }) {
  const [titulo, setTitulo] = useState(idea.titulo);
  const [texto, setTexto] = useState(idea.texto);
  const pendiente = useRef(null); // lo escrito que aún no se ha guardado
  const espera = useRef();
  const areaTitulo = useRef(null);
  const areaTexto = useRef(null);
  useCrecer(areaTitulo, titulo);
  useCrecer(areaTexto, texto);

  const guardar = () => {
    clearTimeout(espera.current);
    if (!pendiente.current) return;
    cambiarIdea(idea.id, pendiente.current);
    pendiente.current = null;
  };
  const escribir = (cambios) => {
    pendiente.current = { ...pendiente.current, ...cambios };
    clearTimeout(espera.current);
    espera.current = setTimeout(guardar, ESPERA);
  };

  // Al salir de la pantalla o de la app se guarda lo que quede
  useEffect(() => {
    const alOcultar = () => document.hidden && guardar();
    document.addEventListener('visibilitychange', alOcultar);
    return () => {
      document.removeEventListener('visibilitychange', alOcultar);
      guardar();
    };
  }, []);

  // Si llega un cambio de otro dispositivo y aquí no se está escribiendo, se enseña
  useEffect(() => {
    if (pendiente.current) return;
    setTitulo(idea.titulo);
    setTexto(idea.texto);
  }, [idea.titulo, idea.texto]);

  return (
    <div className={styles.hoja}>
      <div className={styles.corte} aria-hidden="true"><Tijeras /></div>
      <textarea
        ref={areaTitulo}
        className={styles.titulo}
        value={titulo}
        rows={1}
        onChange={(e) => {
          // El título no lleva saltos de línea, aunque se peguen
          const nuevo = e.target.value.replace(/\n+/g, ' ');
          setTitulo(nuevo);
          escribir({ titulo: nuevo });
        }}
        // Intro pasa al texto
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
          e.preventDefault();
          areaTexto.current.focus();
        }}
        placeholder="Título"
        aria-label="Título"
      />
      <textarea
        ref={areaTexto}
        className={styles.texto}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          escribir({ texto: e.target.value });
        }}
        placeholder="Desarrolla la idea…"
        aria-label="Texto de la idea"
      />
    </div>
  );
}
