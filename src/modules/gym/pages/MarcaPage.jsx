// Ficha de un ejercicio clave: mejor marca y rango, apuntar una marca nueva,
// historial y objetivo. Subir de rango lanza el "sello de rango"; batir una marca
// sin subir de rango, la página de manga "LUCK: 1%".
import { useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  RANGOS, borrarMarca, cargarEjercicios, ejercicioPorId, guardarMarca, guardarObjetivo, textoValor,
} from '../marcas.js';
import { claveHoy, fechaDeClave } from '../data.js';
import BackButton from '../../../shared/BackButton.jsx';
import Celebracion from '../components/Celebracion.jsx';
import SelloRango from '../components/SelloRango.jsx';
import ui from '../../../shared/ui.module.css';
import gym from '../gym.module.css';
import styles from './MarcaPage.module.css';

// Acepta coma o punto ("62,5" o "62.5"); devuelve null si no es un número positivo
function leerNumero(texto) {
  const n = Number(String(texto).trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export default function MarcaPage() {
  const { id } = useParams();
  const ejercicios = useLiveQuery(cargarEjercicios);
  const [valor, setValor] = useState('');
  const [fecha, setFecha] = useState(claveHoy());
  const [logros, setLogros] = useState([]);
  const cerrarCelebracion = useCallback(() => setLogros([]), []);
  // Subida de rango del músculo: { rango, record } (record: texto o null)
  const [sello, setSello] = useState(null);

  if (!ejercicioPorId(id)) return <Navigate to="/gym/progreso" replace />;
  if (!ejercicios) return null;

  const e = ejercicios.find((x) => x.id === id);
  const rango = e.rango >= 0 ? RANGOS[e.rango] : null;
  const siguiente = RANGOS[e.rango + 1];
  const numero = leerNumero(valor);

  const apuntar = async (ev) => {
    ev.preventDefault();
    if (!numero) return;
    const r = await guardarMarca(id, numero, fecha);
    setValor('');

    const record = r.record ? `Nuevo récord: ${textoValor(numero, e.unidad)}` : null;
    // Subir de rango (no cuenta la primera marca, que solo coloca el músculo en su rango)
    if (r.rangoAntes >= 0 && r.rangoDespues > r.rangoAntes) setSello({ rango: r.rangoDespues, record });
    else if (record) setLogros([record]);
  };

  const borrar = (m) => {
    if (window.confirm(`¿Borrar la marca de ${textoValor(m.valor, e.unidad)}?`)) borrarMarca(m.id);
  };

  return (
    <section className={ui.page} data-pagina="ficha">
      <header className={ui.header}>
        <BackButton fallback="/gym/progreso" />
        <div>
          <h1 className={`${ui.title} ${gym.tinta} ${styles.titulo}`}>{e.nombre}</h1>
          <p className={ui.muted}>{e.zona}</p>
        </div>
      </header>

      {/* Rango y progreso hacia el objetivo */}
      <div className={`${gym.panel} ${styles.resumen}`} style={{ '--rango': rango?.color ?? '#5a5a60' }}>
        <span className={styles.placa}>{rango?.nombre ?? '–'}</span>
        <div className={styles.datos}>
          <p className={styles.mejor}>{e.actual == null ? 'Sin marca' : textoValor(e.actual, e.unidad)}</p>
          <p className={ui.muted}>Objetivo: {textoValor(e.objetivo, e.unidad)} · {e.porcentaje} %</p>
          {e.mejor != null && e.mejor > e.actual && (
            <p className={ui.muted}>Récord: {textoValor(e.mejor, e.unidad)}</p>
          )}
          <span className={styles.barra}>
            <span className={styles.relleno} style={{ width: `${e.porcentaje}%` }} />
          </span>
          {siguiente && (
            <p className={styles.siguiente}>
              Rango {siguiente.nombre} a partir de{' '}
              {textoValor(Math.round(((e.objetivo * siguiente.desde) / 100) * 10) / 10, e.unidad)}
            </p>
          )}
        </div>
      </div>

      {/* Nueva marca */}
      <h2 className={gym.cartela}>Nueva marca</h2>
      <form className={`${gym.papel} ${styles.formulario}`} onSubmit={apuntar}>
        <label className={styles.etiqueta}>
          {e.unidad === 'kg' ? 'Peso máximo (kg)' : 'Repeticiones seguidas'}
          <input
            className={styles.campo}
            inputMode="decimal"
            value={valor}
            onChange={(ev) => setValor(ev.target.value)}
            placeholder={e.unidad === 'kg' ? '62,5' : '12'}
          />
        </label>
        <label className={styles.etiqueta}>
          Fecha
          <input
            className={styles.campo}
            type="date"
            value={fecha}
            max={claveHoy()}
            onChange={(ev) => ev.target.value && setFecha(ev.target.value)}
          />
        </label>
        <button className={gym.accion} disabled={!numero}>Apuntar</button>
      </form>

      {/* Historial */}
      <h2 className={gym.cartela}>Historial</h2>
      {e.historial.length === 0 ? (
        <p className={ui.empty}>Aún no has apuntado ninguna marca.</p>
      ) : (
        <ul className={`${gym.panel} ${styles.historial}`}>
          {e.historial.map((m) => (
            <li key={m.id} className={styles.fila}>
              <span className={styles.fecha}>
                {format(fechaDeClave(m.fecha), "d 'de' MMM yyyy", { locale: es })}
              </span>
              <span className={`${styles.valor} ${m.valor === e.mejor ? styles.top : ''}`}>
                {textoValor(m.valor, e.unidad)}
              </span>
              <button className={styles.borrar} onClick={() => borrar(m)} aria-label="Borrar marca">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Objetivo editable: key para reiniciar el campo si cambia */}
      <h2 className={gym.cartela}>Objetivo</h2>
      <EditarObjetivo key={`${id}-${e.objetivo}`} ejercicio={e} />

      {logros.length > 0 && <Celebracion logros={logros} onCerrar={cerrarCelebracion} />}
      {sello && (
        <SelloRango ejercicio={e} rango={sello.rango} record={sello.record} onCerrar={() => setSello(null)} />
      )}
    </section>
  );
}

function EditarObjetivo({ ejercicio }) {
  const [texto, setTexto] = useState(String(ejercicio.objetivo).replace('.', ','));
  const numero = leerNumero(texto);
  const cambiado = numero && numero !== ejercicio.objetivo;

  return (
    <form
      className={`${gym.panel} ${styles.objetivoForm}`}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (cambiado) guardarObjetivo(ejercicio.id, numero);
      }}
    >
      <input
        className={styles.campo}
        inputMode="decimal"
        value={texto}
        onChange={(ev) => setTexto(ev.target.value)}
        aria-label={`Objetivo en ${ejercicio.unidad}`}
      />
      <span className={styles.unidad}>{ejercicio.unidad}</span>
      <button className={gym.secundario} disabled={!cambiado}>Guardar</button>
    </form>
  );
}
