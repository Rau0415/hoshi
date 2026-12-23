// Ficha de un anime: estado, progreso por episodios, próximo episodio,
// enlace a Crunchyroll y nota.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import BackButton from '../../../shared/BackButton.jsx';
import Portada from '../components/Portada.jsx';
import {
  ESTADOS,
  borrarAnime,
  cambiarEstado,
  cambiarProgreso,
  cargarAnime,
  contarVistosHoy,
  episodiosEmitidos,
  guardarNota,
} from '../data.js';
import { porcentaje, textoEmision, textoProgreso, textoProximo } from '../formato.js';
import anime from '../anime.module.css';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import styles from './FichaPage.module.css';

export default function FichaPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  // undefined = cargando; null = no existe
  const a = useLiveQuery(async () => (await cargarAnime(id)) ?? null, [id]);

  // La nota se edita en local y se guarda en cada cambio (sin botón de guardar)
  const [nota, setNota] = useState('');
  useEffect(() => {
    if (a) setNota(a.nota ?? '');
    // solo al abrir la ficha: después manda lo que escribe el usuario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.id]);

  // Episodios saltados al marcar Terminado o Al día: se pregunta si cuentan en el resumen semanal
  const [saltados, setSaltados] = useState(0);
  useEffect(() => setSaltados(0), [id]);

  if (a === undefined) return null;
  if (a === null) {
    return (
      <div className={styles.pagina} data-pagina="ficha">
        <BackButton fallback="/anime" />
        <p className={styles.aviso}>Este anime ya no está en tu lista.</p>
      </div>
    );
  }

  const proximo = textoProximo(a);
  const emitidos = episodiosEmitidos(a);

  const escribirNota = (e) => {
    setNota(e.target.value);
    guardarNota(a.id, e.target.value);
  };

  const responder = (vistosAhora) => {
    if (vistosAhora) contarVistosHoy(a.id, saltados);
    setSaltados(0);
  };

  const borrar = async () => {
    if (!confirm(`¿Quitar «${a.titulo}» de tu lista?`)) return;
    await borrarAnime(a.id);
    navigate('/anime', { replace: true });
  };

  return (
    <>
      {/* Fondo: la portada ampliada y desenfocada, como un cielo de color */}
      <div className={styles.fondo} aria-hidden="true">
        <Portada anime={a} className={styles.fondoImagen} />
      </div>

      <div className={styles.pagina} data-pagina="ficha">
        <BackButton fallback="/anime" />

        <header className={styles.cabecera}>
          <Portada anime={a} className={styles.portada} />
          <div className={styles.datos}>
            <h1 className={styles.titulo}>{a.titulo}</h1>
            {a.temporada && <p className={styles.temporada}>{a.temporada}</p>}
            <p className={styles.emision}>
              {textoEmision(a.emision)}
              {a.episodios ? ` · ${a.episodios} eps.` : ''}
            </p>
            {proximo && <p className={styles.proximo}>{proximo}</p>}
          </div>
        </header>

        {/* Estado */}
        <div className={styles.estados} role="radiogroup" aria-label="Estado">
          {ESTADOS.map((e) => (
            <button
              key={e.id}
              role="radio"
              aria-checked={a.estado === e.id}
              className={`${styles.estado} ${a.estado === e.id ? styles.estadoActivo : ''}`}
              onClick={async () => setSaltados(await cambiarEstado(a.id, e.id))}
            >
              {e.nombre}
            </button>
          ))}
        </div>

        {saltados > 0 && (
          <section className={`${anime.vidrio} ${styles.bloque}`} role="status">
            <p className={styles.pregunta}>
              {saltados === 1 ? 'Has sumado 1 episodio. ¿Lo acabas de ver?' : `Has sumado ${saltados} episodios. ¿Los acabas de ver?`}
            </p>
            <p className={styles.preguntaDetalle}>Si dices que sí, cuentan hoy en el resumen semanal.</p>
            <div className={styles.respuestas}>
              <button className={anime.botonVidrio} onClick={() => responder(false)}>No, hace tiempo</button>
              <button className={anime.boton} onClick={() => responder(true)}>Sí, contarlos</button>
            </div>
          </section>
        )}

        {/* Progreso */}
        <section className={`${anime.vidrio} ${styles.bloque}`}>
          <div className={styles.progresoFila}>
            <button
              className={anime.botonVidrio}
              onClick={() => {
                setSaltados(0);
                cambiarProgreso(a.id, a.progreso - 1);
              }}
              disabled={a.progreso === 0}
              aria-label="Restar un episodio"
            >
              −1
            </button>
            <div className={styles.progresoTexto}>
              <span className={`${anime.brillo} ${styles.progresoNumero}`}>{textoProgreso(a)}</span>
              {a.emision !== 'FINISHED' && emitidos > 0 && (
                <span className={styles.emitidos}>{emitidos} emitidos</span>
              )}
            </div>
            <button
              className={anime.boton}
              onClick={() => cambiarProgreso(a.id, a.progreso + 1)}
              disabled={a.episodios != null && a.progreso >= a.episodios}
              aria-label="Sumar un episodio"
            >
              +1
            </button>
          </div>
          <div className={anime.barra}>
            <div className={anime.barraRelleno} style={{ width: `${porcentaje(a)}%` }} />
          </div>
        </section>

        {a.crunchyrollUrl && (
          <a className={`${anime.boton} ${styles.crunchy}`} href={a.crunchyrollUrl} target="_blank" rel="noreferrer">
            <LogoServicio nombre="Crunchyroll" tamano={22} suelto color="currentColor" />
            Ver en Crunchyroll
          </a>
        )}

        <section className={`${anime.vidrio} ${styles.bloque}`}>
          <label className={styles.etiqueta} htmlFor="nota">
            Nota
          </label>
          <textarea
            id="nota"
            className={`${anime.campo} ${styles.nota}`}
            value={nota}
            onChange={escribirNota}
            placeholder="Lo que quieras apuntar…"
            rows={3}
          />
        </section>

        <button className={styles.borrar} onClick={borrar}>
          Quitar de mi lista
        </button>
      </div>
    </>
  );
}
