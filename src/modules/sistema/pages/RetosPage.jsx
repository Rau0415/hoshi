// Retos (misiones únicas): crear con un rango de dificultad, completar y borrar
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useLiveQuery } from 'dexie-react-hooks';
import { RANGOS_RETO, alternarReto, borrarReto, cargarRetos, crearReto } from '../data.js';
import BackButton from '../../../shared/BackButton.jsx';
import Rotulo from '../components/Rotulo.jsx';
import { AYUDA_NUEVO_RETO, AYUDA_RETOS } from '../ayudas.jsx';
import sistema from '../sistema.module.css';
import styles from './EditarPage.module.css';

export default function RetosPage() {
  const retos = useLiveQuery(cargarRetos);
  const [nombre, setNombre] = useState('');
  const [rango, setRango] = useState('c');

  const crear = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    await crearReto(nombre, rango);
    setNombre('');
  };

  const borrar = (r) => {
    if (window.confirm(`¿Borrar el reto "${r.nombre}"?${r.completadoEn ? ' Perderás la XP que te dio.' : ''}`)) {
      borrarReto(r.id);
    }
  };

  const pendientes = retos?.filter((r) => !r.completadoEn) ?? [];
  const completados = retos?.filter((r) => r.completadoEn) ?? [];

  const fila = (r) => (
    <li key={r.id} className={styles.fila}>
      <button
        className={styles.marcar}
        onClick={() => alternarReto(r)}
        aria-pressed={!!r.completadoEn}
        aria-label={r.completadoEn ? `Desmarcar ${r.nombre}` : `Completar ${r.nombre}`}
      >
        <span className={`${sistema.casilla} ${r.completadoEn ? sistema.casillaMarcada : ''}`} aria-hidden="true">
          {r.completadoEn && '✓'}
        </span>
      </button>
      <span className={`${sistema.placa} ${sistema[`rango-${r.rango}`]}`}>{r.rango.toUpperCase()}</span>
      <span className={styles.nombre}>
        {r.nombre}
        {r.completadoEn && (
          <small className={styles.fecha}>{format(r.completadoEn, "d 'de' MMM yyyy", { locale: es })}</small>
        )}
      </span>
      <button className={styles.borrar} onClick={() => borrar(r)} aria-label={`Borrar ${r.nombre}`}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );

  return (
    <section className={styles.pagina} data-pagina="ficha">
      <header className={styles.cabecera}>
        <BackButton fallback="/sistema" />
        <h1 className={`${sistema.brillo} ${styles.titulo}`}>Retos</h1>
      </header>

      <form className={sistema.ventana} onSubmit={crear}>
        <Rotulo ayuda={AYUDA_NUEVO_RETO}>Nuevo reto</Rotulo>
        <label className={styles.campoEtiqueta} htmlFor="reto-nombre">Reto</label>
        <input
          id="reto-nombre"
          className={sistema.campo}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Llegar a 10 dominadas"
          autoComplete="off"
        />
        <p className={styles.campoEtiqueta}>Dificultad</p>
        <div className={styles.rangos} role="radiogroup" aria-label="Dificultad">
          {RANGOS_RETO.map((r) => (
            <button
              type="button"
              key={r.id}
              role="radio"
              aria-checked={rango === r.id}
              className={`${styles.rangoOpcion} ${sistema[`rango-${r.id}`]} ${rango === r.id ? styles.rangoElegido : ''}`}
              onClick={() => setRango(r.id)}
            >
              <span className={styles.rangoLetra}>{r.nombre}</span>
              <span className={styles.rangoXp}>{r.xp} XP</span>
            </button>
          ))}
        </div>
        <button className={`${sistema.boton} ${styles.enviar}`} disabled={!nombre.trim()}>Añadir</button>
      </form>

      <div className={sistema.ventana}>
        <Rotulo ayuda={AYUDA_RETOS}>Activos</Rotulo>
        {pendientes.length === 0 && <p className={sistema.vacio}>[No tienes retos activos.]</p>}
        <ul className={styles.lista}>{pendientes.map(fila)}</ul>
      </div>

      {completados.length > 0 && (
        <div className={sistema.ventana}>
          <Rotulo icono="✓">Completados</Rotulo>
          <ul className={styles.lista}>{completados.map(fila)}</ul>
        </div>
      )}
    </section>
  );
}
