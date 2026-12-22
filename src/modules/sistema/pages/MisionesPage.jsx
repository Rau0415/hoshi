// Editar las misiones diarias: crear, modificar y borrar
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { borrarMision, cargarMisiones, crearMision, editarMision, esSemanal } from '../data.js';
import BackButton from '../../../shared/BackButton.jsx';
import Rotulo from '../components/Rotulo.jsx';
import { AYUDA_MISIONES, AYUDA_NUEVA_MISION } from '../ayudas.jsx';
import sistema from '../sistema.module.css';
import styles from './EditarPage.module.css';

// Campos de una misión con cantidad, como textos (para poder escribir "6,5")
const CANTIDAD_VACIA = { unidad: '', minimo: '', ampliacion: '', paso: '1' };

/** Lee un número escrito con coma o punto; null si no vale. */
function numero(texto) {
  const n = Number(String(texto).replace(',', '.').trim());
  return texto !== '' && Number.isFinite(n) && n > 0 ? n : null;
}

/** Convierte los campos en { unidad, minimo, ampliacion, paso } o null si falta algo. */
function leerCantidad(c) {
  const minimo = numero(c.minimo);
  const paso = numero(c.paso) ?? 1;
  const ampliacion = c.ampliacion.trim() ? numero(c.ampliacion) : null;
  if (minimo == null || (c.ampliacion.trim() && (ampliacion == null || ampliacion <= minimo))) return null;
  return { unidad: c.unidad.trim(), minimo, ampliacion, paso };
}

const aTexto = (n) => (n == null ? '' : String(n).replace('.', ','));

/** Campos de mínimo, unidad, ampliación y paso (al crear y al modificar). */
function CamposCantidad({ valor, onChange, id }) {
  const cambiar = (campo) => (e) => onChange({ ...valor, [campo]: e.target.value });
  return (
    <div className={styles.cantidad}>
      <label className={styles.campoEtiqueta} htmlFor={`${id}-min`}>Mínimo</label>
      <label className={styles.campoEtiqueta} htmlFor={`${id}-unidad`}>Unidad</label>
      <input id={`${id}-min`} className={sistema.campo} inputMode="decimal" value={valor.minimo}
        onChange={cambiar('minimo')} placeholder="20" autoComplete="off" />
      <input id={`${id}-unidad`} className={sistema.campo} value={valor.unidad}
        onChange={cambiar('unidad')} placeholder="págs, km, min…" autoComplete="off" />
      <label className={styles.campoEtiqueta} htmlFor={`${id}-amp`}>Ampliación (opcional)</label>
      <label className={styles.campoEtiqueta} htmlFor={`${id}-paso`}>Cada − / +</label>
      <input id={`${id}-amp`} className={sistema.campo} inputMode="decimal" value={valor.ampliacion}
        onChange={cambiar('ampliacion')} placeholder="40" autoComplete="off" />
      <input id={`${id}-paso`} className={sistema.campo} inputMode="decimal" value={valor.paso}
        onChange={cambiar('paso')} placeholder="1" autoComplete="off" />
    </div>
  );
}

export default function MisionesPage() {
  const misiones = useLiveQuery(cargarMisiones);
  const [nombre, setNombre] = useState('');
  const [objetivo, setObjetivo] = useState('');
  // Tipo de la misión nueva: 'marcar' (un toque) o 'cantidad' (− y +, como la de sueño)
  const [tipo, setTipo] = useState('marcar');
  // Cada cuánto: 'dia' (misión diaria) o 'semana' (una vez de lunes a domingo, el día que se quiera)
  const [frecuencia, setFrecuencia] = useState('dia');
  const semanal = frecuencia === 'semana';
  const [cantidad, setCantidad] = useState(CANTIDAD_VACIA);
  // Misión que se está modificando: { id, nombre, objetivo, cantidad?, sueno? } o null
  const [editando, setEditando] = useState(null);

  // Las semanales se marcan con un toque (sin cantidad)
  const cantidadNueva = tipo === 'cantidad' && !semanal ? leerCantidad(cantidad) : null;
  const puedeCrear = nombre.trim() && (tipo === 'marcar' || semanal || cantidadNueva);

  const crear = async (e) => {
    e.preventDefault();
    if (!puedeCrear) return;
    await crearMision(nombre, objetivo, cantidadNueva, semanal);
    setNombre('');
    setObjetivo('');
    setCantidad(CANTIDAD_VACIA);
  };

  const borrar = (m) => {
    if (window.confirm(`¿Borrar la misión "${m.nombre}"? Dejará de contar desde hoy; la XP ganada se conserva.`)) {
      borrarMision(m.id);
    }
  };

  const empezarEdicion = (m) =>
    setEditando({
      id: m.id,
      nombre: m.nombre,
      objetivo: m.objetivo ?? '',
      // Solo las de cantidad del usuario tienen estos campos (la de sueño va con sus números fijos)
      cantidad: m.tipo === 'cantidad'
        ? { unidad: m.unidad ?? '', minimo: aTexto(m.minimo), ampliacion: aTexto(m.ampliacion), paso: aTexto(m.paso ?? 1) }
        : null,
      sueno: m.tipo === 'sueno',
    });
  const cantidadEditada = editando?.cantidad ? leerCantidad(editando.cantidad) : null;

  return (
    <section className={styles.pagina} data-pagina="ficha">
      <header className={styles.cabecera}>
        <BackButton fallback="/sistema" />
        <h1 className={`${sistema.brillo} ${styles.titulo}`}>Misiones diarias</h1>
      </header>

      <form className={sistema.ventana} onSubmit={crear}>
        <Rotulo ayuda={AYUDA_NUEVA_MISION}>Nueva misión</Rotulo>
        <label className={styles.campoEtiqueta} htmlFor="mision-nombre">Nombre</label>
        <input
          id="mision-nombre"
          className={sistema.campo}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Flexiones"
          autoComplete="off"
        />

        <span className={styles.campoEtiqueta}>Cada</span>
        <div className={styles.tipos} role="radiogroup" aria-label="Cada cuánto">
          {[['dia', 'Diaria', 'Todos los días'], ['semana', 'Semanal', 'Una vez de lunes a domingo']].map(
            ([id, texto, detalle]) => (
              <button key={id} type="button" role="radio" aria-checked={frecuencia === id}
                className={`${styles.tipo} ${frecuencia === id ? styles.tipoElegido : ''}`} onClick={() => setFrecuencia(id)}>
                {texto}
                <small>{detalle}</small>
              </button>
            ),
          )}
        </div>

        {!semanal && <span className={styles.campoEtiqueta}>Tipo</span>}
        {!semanal && <div className={styles.tipos} role="radiogroup" aria-label="Tipo de misión">
          {[['marcar', 'Marcar', 'Un toque al hacerla'], ['cantidad', 'Con cantidad', 'Con − y +, como Dormir']].map(
            ([id, texto, detalle]) => (
              <button key={id} type="button" role="radio" aria-checked={tipo === id}
                className={`${styles.tipo} ${tipo === id ? styles.tipoElegido : ''}`} onClick={() => setTipo(id)}>
                {texto}
                <small>{detalle}</small>
              </button>
            ),
          )}
        </div>}

        {tipo === 'marcar' || semanal ? (
          <>
            <label className={styles.campoEtiqueta} htmlFor="mision-objetivo">Objetivo (opcional)</label>
            <input
              id="mision-objetivo"
              className={sistema.campo}
              value={objetivo}
              onChange={(e) => setObjetivo(e.target.value)}
              placeholder="100, 10km, 20 min…"
              autoComplete="off"
            />
          </>
        ) : (
          <>
            <CamposCantidad valor={cantidad} onChange={setCantidad} id="nueva" />
            {cantidad.ampliacion.trim() && !cantidadNueva && numero(cantidad.minimo) && (
              <p className={styles.nota}>La ampliación tiene que ser mayor que el mínimo.</p>
            )}
          </>
        )}
        <button className={`${sistema.boton} ${styles.enviar}`} disabled={!puedeCrear}>Añadir</button>
      </form>

      <div className={sistema.ventana}>
        <Rotulo ayuda={AYUDA_MISIONES}>Misiones</Rotulo>
        {misiones?.length === 0 && <p className={sistema.vacio}>[Aún no tienes misiones diarias.]</p>}
        <ul className={styles.lista}>
          {misiones?.map((m) =>
            editando?.id === m.id ? (
              // Fila en modo edición
              <li key={m.id} className={styles.edicion}>
                <input
                  className={sistema.campo}
                  value={editando.nombre}
                  onChange={(e) => setEditando({ ...editando, nombre: e.target.value })}
                  aria-label="Nombre"
                  autoFocus
                />
                {editando.cantidad ? (
                  <CamposCantidad valor={editando.cantidad} id={`m${m.id}`}
                    onChange={(c) => setEditando({ ...editando, cantidad: c })} />
                ) : (
                  !editando.sueno && (
                    <input
                      className={sistema.campo}
                      value={editando.objetivo}
                      onChange={(e) => setEditando({ ...editando, objetivo: e.target.value })}
                      placeholder="Objetivo (opcional)"
                      aria-label="Objetivo"
                    />
                  )
                )}
                <div className={styles.botones}>
                  <button className={sistema.enlace} onClick={() => setEditando(null)}>Cancelar</button>
                  <button
                    className={sistema.boton}
                    disabled={!editando.nombre.trim() || (editando.cantidad && !cantidadEditada)}
                    onClick={async () => {
                      // La de sueño conserva su objetivo; las demás, el que se haya escrito
                      await editarMision(m.id, editando.nombre, editando.objetivo, cantidadEditada);
                      setEditando(null);
                    }}
                  >
                    Guardar
                  </button>
                </div>
              </li>
            ) : (
            <li key={m.id} className={styles.fila}>
              <button
                className={styles.editar}
                onClick={() => empezarEdicion(m)}
                aria-label={`Modificar ${m.nombre}`}
              >
                <span className={styles.nombre}>
                  {m.nombre}
                  {esSemanal(m) && <span className={styles.semanal}> · semanal</span>}
                </span>
                {m.objetivo && (
                  <span className={styles.detalle}>
                    [{m.objetivo}
                    {m.tipo === 'cantidad' && m.ampliacion != null && ` · +${aTexto(m.ampliacion)}${m.unidad ?? ''}`}]
                  </span>
                )}
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                </svg>
              </button>
              <button className={styles.borrar} onClick={() => borrar(m)} aria-label={`Borrar ${m.nombre}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
            )
          )}
        </ul>
        <p className={styles.nota}>
          Toca una misión para modificarla. Cada misión hecha da 10 XP, y completar todas las del día,
          20 XP más; con racha, la XP se multiplica (+10 % por día, hasta ×2). Una misión nueva cuenta desde hoy.
        </p>
      </div>
    </section>
  );
}
