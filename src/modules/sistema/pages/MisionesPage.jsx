// Editar las misiones diarias: crear, modificar y borrar
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { borrarMision, cargarMisiones, crearMision, editarMision } from '../data.js';
import BackButton from '../../../shared/BackButton.jsx';
import Rotulo from '../components/Rotulo.jsx';
import { AYUDA_MISIONES, AYUDA_NUEVA_MISION } from '../ayudas.jsx';
import sistema from '../sistema.module.css';
import styles from './EditarPage.module.css';

export default function MisionesPage() {
  const misiones = useLiveQuery(cargarMisiones);
  const [nombre, setNombre] = useState('');
  const [objetivo, setObjetivo] = useState('');
  // Misión que se está modificando: { id, nombre, objetivo } o null
  const [editando, setEditando] = useState(null);

  const crear = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    await crearMision(nombre, objetivo);
    setNombre('');
    setObjetivo('');
  };

  const borrar = (m) => {
    if (window.confirm(`¿Borrar la misión "${m.nombre}"? Dejará de contar desde hoy; la XP ganada se conserva.`)) {
      borrarMision(m.id);
    }
  };

  return (
    <section className={styles.pagina}>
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
        <label className={styles.campoEtiqueta} htmlFor="mision-objetivo">Objetivo (opcional)</label>
        <input
          id="mision-objetivo"
          className={sistema.campo}
          value={objetivo}
          onChange={(e) => setObjetivo(e.target.value)}
          placeholder="100, 10km, 20 min…"
          autoComplete="off"
        />
        <button className={`${sistema.boton} ${styles.enviar}`} disabled={!nombre.trim()}>Añadir</button>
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
                <input
                  className={sistema.campo}
                  value={editando.objetivo}
                  onChange={(e) => setEditando({ ...editando, objetivo: e.target.value })}
                  placeholder="Objetivo (opcional)"
                  aria-label="Objetivo"
                />
                <div className={styles.botones}>
                  <button className={sistema.enlace} onClick={() => setEditando(null)}>Cancelar</button>
                  <button
                    className={sistema.boton}
                    disabled={!editando.nombre.trim()}
                    onClick={async () => {
                      await editarMision(m.id, editando.nombre, editando.objetivo);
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
                onClick={() => setEditando({ id: m.id, nombre: m.nombre, objetivo: m.objetivo ?? '' })}
                aria-label={`Modificar ${m.nombre}`}
              >
                <span className={styles.nombre}>{m.nombre}</span>
                {m.objetivo && <span className={styles.detalle}>[{m.objetivo}]</span>}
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
