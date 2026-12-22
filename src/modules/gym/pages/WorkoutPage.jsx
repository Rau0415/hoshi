// Entreno de un día: se elige el tipo (uno por día) y, si se quiere, notas.
// Todo se guarda al momento.
import { useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  TIPOS, cargarDiasEntrenados, cargarEntreno, detectarLogros, esClaveValida,
  fechaDeClave, guardarNotas, guardarTipo,
} from '../data.js';
import BackButton from '../../../shared/BackButton.jsx';
import Celebracion from '../components/Celebracion.jsx';
import ui from '../../../shared/ui.module.css';
import gym from '../gym.module.css';
import styles from './WorkoutPage.module.css';

export default function WorkoutPage() {
  const { fecha } = useParams();
  // Mientras carga es undefined; si no hay entreno ese día, null
  const workout = useLiveQuery(() => cargarEntreno(fecha), [fecha]);
  // Logros conseguidos al marcar el día (si hay, se muestra la animación)
  const [logros, setLogros] = useState([]);
  const cerrarCelebracion = useCallback(() => setLogros([]), []);

  if (!esClaveValida(fecha)) return <Navigate to="/gym" replace />;

  const dia = fechaDeClave(fecha);
  const titulo = isToday(dia) ? 'Hoy' : format(dia, 'EEEE d', { locale: es });
  const subtitulo = format(dia, "d 'de' MMMM 'de' yyyy", { locale: es });
  const tipoActual = workout?.type ?? null;

  // Tocar el tipo ya elegido lo desmarca (el día deja de contar como entrenado)
  const elegir = async (id) => {
    const nuevo = id === tipoActual ? null : id;

    // Solo se celebra al marcar un día que no estaba entrenado (no al cambiar de tipo)
    if (nuevo && !tipoActual) {
      const dias = await cargarDiasEntrenados();
      dias.delete(fecha);
      await guardarTipo(fecha, nuevo);
      const conseguidos = detectarLogros([...dias.keys()], fecha);
      if (conseguidos.length) setLogros(conseguidos);
      return;
    }
    await guardarTipo(fecha, nuevo);
  };

  return (
    <section className={ui.page} data-pagina="ficha">
      <header className={ui.header}>
        <BackButton fallback="/gym" />
        <div>
          <h1 className={`${ui.title} ${gym.tinta} ${styles.titulo}`}>{titulo}</h1>
          <p className={ui.muted}>{subtitulo}</p>
        </div>
      </header>

      {workout !== undefined && (
        <>
          <h2 className={gym.cartela}>Entreno</h2>
          <div className={styles.tipos} role="radiogroup" aria-label="Tipo de entreno">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={t.id === tipoActual}
                className={`${gym.panel} ${styles.tipo} ${t.id === tipoActual ? styles.elegido : ''}`}
                onClick={() => elegir(t.id)}
              >
                <span className={styles.tipoNombre}>{t.nombre}</span>
                <span className={styles.tipoDetalle}>{t.detalle}</span>
              </button>
            ))}
          </div>
          {!tipoActual && <p className={`${ui.muted} ${styles.ayuda}`}>Toca un tipo para marcar el día.</p>}

          <h2 className={gym.cartela}>Notas</h2>
          {/* key: si cambia el día, el campo se reinicia con las notas de ese día */}
          <NotasEntreno key={fecha} fecha={fecha} inicial={workout?.notes ?? ''} />
        </>
      )}

      {logros.length > 0 && <Celebracion logros={logros} onCerrar={cerrarCelebracion} />}
    </section>
  );
}

// Campo de notas: guarda en cada cambio (sin botón de guardar)
function NotasEntreno({ fecha, inicial }) {
  const [texto, setTexto] = useState(inicial);
  return (
    <textarea
      className={`${ui.input} ${styles.notas}`}
      value={texto}
      placeholder="Cómo ha ido, sensaciones…"
      rows={3}
      onChange={(e) => {
        setTexto(e.target.value);
        guardarNotas(fecha, e.target.value);
      }}
    />
  );
}
