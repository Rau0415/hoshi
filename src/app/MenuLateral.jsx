// Menú lateral del PC: todos los apartados a la vista, con su foto y su dato vivo.
// En el iPhone no existe (allí se navega desde Inicio y con la estrella).
import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { APARTADOS, ordenar } from '../modules/inicio/apartados.js';
import { cargarDisposicion, cargarResumen } from '../modules/inicio/datos.js';
import IndicadorSync from '../modules/inicio/IndicadorSync.jsx';
import { teclaOcupada } from '../shared/teclado.js';
import zorro from '../shared/assets/logo-zorro.webp';
import letras from '../shared/assets/logo-letras.webp';
import styles from './MenuLateral.module.css';

export default function MenuLateral() {
  const navigate = useNavigate();
  const resumen = useLiveQuery(cargarResumen);
  const disposicion = useLiveQuery(cargarDisposicion);
  // El mismo orden que en Inicio, sin los apartados ocultos
  const lista = disposicion
    ? ordenar(disposicion.orden).filter((a) => !disposicion.ocultos.includes(a.id))
    : [];

  // Teclas 1, 2, 3… para ir a cada apartado y 0 para Inicio
  const ids = lista.map((a) => a.id).join();
  useEffect(() => {
    const rutas = ['', ...ids.split(',')];
    const alPulsar = (e) => {
      if (!/^\d$/.test(e.key) || e.repeat || teclaOcupada(e)) return;
      const ruta = rutas[Number(e.key)];
      if (ruta !== undefined) navigate(`/${ruta}`);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [ids, navigate]);

  return (
    <aside className={styles.menu}>
      <NavLink to="/" end className={styles.logo} title="Inicio (tecla 0)">
        <img className={styles.zorro} src={zorro} alt="" />
        <img className={styles.hoshi} src={letras} alt="Hoshi" />
        <span className={styles.sync}><IndicadorSync /></span>
      </NavLink>

      <nav className={styles.lista} aria-label="Apartados">
        {lista.map((a, i) => (
          <NavLink
            key={a.id}
            to={`/${a.id}`}
            data-module={a.id}
            className={({ isActive }) => `${styles.enlace} ${isActive ? styles.activo : ''}`}
            title={`${a.nombre} (tecla ${i + 1})`}
          >
            <img className={styles.foto} src={a.foto} style={{ objectPosition: a.encuadre }} alt="" />
            <span className={styles.texto}>
              <span className={styles.nombre}>{a.nombre}</span>
              <span className={styles.dato}>{resumen?.[a.id] ?? '\u00a0'}</span>
            </span>
            <kbd className={styles.tecla} aria-hidden="true">{i + 1}</kbd>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
