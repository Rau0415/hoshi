// Colección de logros: los conseguidos y lo que falta para el siguiente nivel de cada serie
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { cargarLogros, cargarLogrosVistos, verLogros } from '../logros.js';
import BackButton from '../../../shared/BackButton.jsx';
import Rotulo from '../components/Rotulo.jsx';
import { AYUDA_LOGROS } from '../ayudas.jsx';
import sistema from '../sistema.module.css';
import editar from './EditarPage.module.css';
import styles from './LogrosPage.module.css';

const APARTADOS = [
  { id: 'sistema', nombre: 'Sistema' },
  { id: 'gym', nombre: 'Gym' },
  { id: 'anime', nombre: 'Anime' },
  { id: 'links', nombre: 'Links' },
  { id: 'musica', nombre: 'Música' },
  { id: 'economia', nombre: 'Economía' },
];

function textoProgreso(s) {
  if (s.id === 'cazador') return s.siguiente ? `Nivel ${s.valor} de ${s.siguiente}` : `Nivel ${s.valor}`;
  if (s.siguiente === 1) return 'Aún sin empezar';
  return s.siguiente ? `${s.valor} de ${s.siguiente} ${s.unidad}` : `${s.valor} ${s.unidad}`;
}

function Barra({ valor, maximo, etiqueta }) {
  return (
    <div className={styles.barra} role="progressbar" aria-label={etiqueta} aria-valuenow={valor} aria-valuemin={0} aria-valuemax={maximo}>
      <div style={{ transform: `scaleX(${Math.min(1, valor / maximo)})` }} />
    </div>
  );
}

export default function LogrosPage() {
  const logros = useLiveQuery(cargarLogros);
  // Los ya vistos al entrar (undefined: cargando): lo demás se marca como nuevo en esta visita
  const [vistos, setVistos] = useState();
  useEffect(() => {
    cargarLogrosVistos().then(setVistos);
  }, []);
  useEffect(() => {
    if (logros && vistos !== undefined) verLogros(logros.conseguidos);
  }, [logros, vistos]);

  // La primera vez no se marca nada: serían todos nuevos
  const esNuevo = (s) => !!vistos && s.niveles.slice(0, s.hechos).some((n) => !vistos.includes(`${s.id}:${n}`));

  return (
    <section className={`${editar.pagina} ${styles.pagina}`} data-pagina="dos">
      <header className={`${editar.cabecera} ${styles.entera}`}>
        <BackButton fallback="/sistema" />
        <h1 className={`${sistema.brillo} ${editar.titulo}`}>Logros</h1>
      </header>

      {logros && (
        <>
          <div className={`${sistema.panel} ${styles.entera}`}>
            <Rotulo ayuda={AYUDA_LOGROS}>Colección</Rotulo>
            <p className={styles.total}>
              <strong className={sistema.brillo}>{logros.conseguidos.length}</strong> de {logros.total}
            </p>
            <Barra valor={logros.conseguidos.length} maximo={logros.total} etiqueta="Logros conseguidos" />
            {logros.cerca && (
              <p className={styles.cerca}>
                El más cercano: <strong>{logros.cerca.nombre}</strong>, {textoProgreso(logros.cerca)}
              </p>
            )}
          </div>

          {APARTADOS.map((a) => (
            // data-module da a cada grupo el color de su apartado
            <div key={a.id} className={sistema.panel}>
              <Rotulo icono="★">{a.nombre}</Rotulo>
              <ul className={styles.series} data-module={a.id}>
                {logros.series.filter((s) => s.apartado === a.id).map((s) => (
                  <li key={s.id}>
                    <p className={styles.nombre}>
                      {s.nombre}
                      {esNuevo(s) && <span className={styles.nuevo}>Nuevo</span>}
                    </p>
                    <p className={styles.progreso}>
                      {textoProgreso(s)}
                      {!s.siguiente && ' · Completa'}
                    </p>
                    <ol className={styles.niveles}>
                      {s.niveles.map((n, i) => (
                        <li key={n} className={i < s.hechos ? styles.hecho : ''}>
                          <span aria-hidden="true">{s.textos?.[i] ?? n}</span>
                          <span className={styles.oculto}>
                            {s.textos ? `Rango ${s.textos[i]}` : n}: {i < s.hechos ? 'conseguido' : 'pendiente'}
                          </span>
                        </li>
                      ))}
                    </ol>
                    {s.siguiente && <Barra valor={s.valor} maximo={s.siguiente} etiqueta={`Siguiente nivel de ${s.nombre}`} />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
