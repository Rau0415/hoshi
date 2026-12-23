// Pantalla principal del Sistema: estado del cazador, misión diaria, misiones semanales,
// estadísticas y retos. Aquí también salen las ventanas de LEVEL UP / LEVEL DOWN,
// de rango y de misión diaria completada.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  alternarMision,
  alternarReto,
  alternarSemanal,
  cargarSemanalesHechas,
  esSemanal,
  semanaDe,
  XP_MISION_SEMANAL,
  ajustarStats,
  cargarCumplidas,
  cargarEstado,
  cargarCantidades,
  guardarCantidad,
  parametrosCantidad,
  XP_SUENO_EXTRA,
  cargarMisiones,
  cargarNivelVisto,
  cargarRetos,
  claveHoy,
  guardarNivelVisto,
  rangoDeNivel,
  PUNTOS_POR_NIVEL,
  STATS,
  subirStat,
  xpReto,
} from '../data.js';
import { cargarLogros, cargarLogrosVistos } from '../logros.js';
import Racha from '../components/Racha.jsx';
import MisionCompletada from '../components/MisionCompletada.jsx';
import { AYUDA_ESTADO, AYUDA_MISIONES, AYUDA_RETOS, AYUDA_SEMANALES, AYUDA_STATS } from '../ayudas.jsx';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import SistemaHeader from '../components/SistemaHeader.jsx';
import Rotulo from '../components/Rotulo.jsx';
import VentanaSistema from '../components/VentanaSistema.jsx';
import sombras from '../assets/jinwoo-sombras.jpg';
import despertar from '../assets/despertar.jpg';
import sistema from '../sistema.module.css';
import avisos from '../components/Avisos.module.css';
import styles from './EstadoPage.module.css';

const ResumenSemanal = lazy(() => import('../components/ResumenSemanal.jsx'));

export default function EstadoPage() {
  const hoy = claveHoy();
  const estado = useLiveQuery(cargarEstado);
  const todas = useLiveQuery(cargarMisiones);
  // Las diarias (se reinician cada día) y las semanales (una vez de lunes a domingo)
  const misiones = todas?.filter((m) => !esSemanal(m));
  const semanales = todas?.filter(esSemanal);
  const semanaHechas = useLiveQuery(() => cargarSemanalesHechas(hoy), [hoy]);
  const hechas = useLiveQuery(() => cargarCumplidas(hoy), [hoy]);
  const retos = useLiveQuery(cargarRetos);
  const logros = useLiveQuery(async () => {
    const [l, vistos] = await Promise.all([cargarLogros(), cargarLogrosVistos()]);
    return { hechos: l.conseguidos.length, total: l.total, nuevos: vistos ? l.conseguidos.filter((id) => !vistos.includes(id)).length : 0 };
  });
  // Cantidades apuntadas hoy en las misiones con cantidad (sueño y las del usuario)
  const cantidades = useLiveQuery(() => cargarCantidades(hoy), [hoy]);

  // Subida de nivel pendiente de mostrar: { desde, hasta, paso }
  const [subida, setSubida] = useState(null);
  // Bajada de nivel: { desde, hasta, quitados }
  const [bajada, setBajada] = useState(null);
  // Misión diaria recién completada: { xp, mult, racha }
  const [completada, setCompletada] = useState(null);
  // Resumen semanal abierto a mano (los domingos sale solo: ver AvisoResumen)
  const [verResumen, setVerResumen] = useState(false);
  // Mientras hay una ventana de nivel abierta no se vuelve a comprobar
  const avisando = useRef(false);

  useEffect(() => {
    if (!estado || avisando.current) return;
    let cancelado = false;
    cargarNivelVisto(estado.nivel).then(async (visto) => {
      if (cancelado) return;
      if (estado.nivel > visto) {
        avisando.current = true;
        setSubida({ desde: visto, hasta: estado.nivel });
      } else if (estado.nivel < visto) {
        // Se ha perdido XP: se baja el nivel y se retiran los puntos que sobran
        avisando.current = true;
        const quitados = await ajustarStats(estado.nivel);
        await guardarNivelVisto(estado.nivel);
        setBajada({ desde: visto, hasta: estado.nivel, quitados });
      }
    });
    return () => {
      cancelado = true;
    };
  }, [estado]);

  // Marca o desmarca una misión; si con ella se completan todas, sale la ventana
  const marcarMision = async (id) => {
    const marcando = !hechas.has(id);
    await alternarMision(id, hoy);
    if (marcando) await comprobarCompleta(id);
  };

  // Si con este cambio quedan todas hechas, sale la ventana de misión completada
  const comprobarCompleta = async (id) => {
    if (misiones.every((m) => m.id === id || hechas.has(m.id))) {
      const e = await cargarEstado();
      setCompletada({ xp: e.xpHoy, mult: e.multiplicadorHoy, racha: e.racha, misiones: misiones.length });
    }
  };

  // Misiones con cantidad: − / + de paso en paso (la primera vez empieza cerca del mínimo;
  // en el sueño, en 7 h)
  const cambiarCantidad = async (m, signo) => {
    const p = parametrosCantidad(m);
    const antes = cantidades?.get(m.id) ?? null;
    const nuevo =
      antes == null
        ? Math.max(0, signo > 0 ? p.inicio : p.inicio - p.paso)
        : Math.min(p.max, Math.max(0, Math.round((antes + signo * p.paso) * 100) / 100));
    await guardarCantidad(m.id, hoy, nuevo);
    if (!hechas.has(m.id) && nuevo >= p.minimo) await comprobarCompleta(m.id);
  };

  const cerrarBajada = () => {
    avisando.current = false;
    setBajada(null);
  };

  const cerrarSubida = async () => {
    await guardarNivelVisto(subida.hasta);
    // Si además ha cambiado de rango, se enseña después la ventana de rango
    const rangoNuevo = rangoDeNivel(subida.hasta);
    if (subida.paso !== 'rango' && rangoNuevo !== rangoDeNivel(subida.desde)) {
      setSubida({ ...subida, paso: 'rango' });
    } else {
      avisando.current = false;
      setSubida(null);
    }
  };

  if (!estado || !misiones || !hechas || !retos || !semanaHechas) return null;

  const pendientes = retos.filter((r) => !r.completadoEn);
  const completados = retos.length - pendientes.length;
  const todasHechas = misiones.length > 0 && misiones.every((m) => hechas.has(m.id));
  const porcentaje = Math.round((estado.xpNivel / estado.xpSiguiente) * 100);

  return (
    <>
      <SistemaHeader />

      {verResumen && (
        <Suspense fallback={null}>
          <ResumenSemanal inicial={semanaDe(hoy).lunes} onCerrar={() => setVerResumen(false)} />
        </Suspense>
      )}

      <div className={styles.pagina} data-pagina="dos" data-nivel>
        {/* En el PC son dos columnas; en el iPhone, una sola con el orden de siempre (`order` en el CSS) */}
        <div data-columna className={styles.columnaEstado}>
        {/* ---------- Estado ---------- */}
        <section className={sistema.panel}>
          <Rotulo ayuda={AYUDA_ESTADO}>Estado</Rotulo>
          <div className={styles.estado}>
            <div>
              <p className={styles.etiqueta}>Nivel</p>
              <p className={`${sistema.brillo} ${styles.nivel}`}>{estado.nivel}</p>
            </div>
            <div className={styles.rango}>
              <p className={styles.etiqueta}>Rango</p>
              <span className={`${sistema.placa} ${sistema[`rango-${estado.rango.toLowerCase()}`]} ${styles.placaGrande}`}>
                {estado.rango}
              </span>
            </div>
          </div>

          <div className={styles.barra} role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100}
            aria-label="Experiencia del nivel">
            <div className={styles.relleno} style={{ width: `${porcentaje}%` }} />
          </div>
          <p className={styles.xp}>
            <span>XP {estado.xpNivel} / {estado.xpSiguiente}</span>
            <span>Total {estado.xpTotal}</span>
          </p>

          <dl className={styles.desglose}>
            <div><dt>Misiones</dt><dd>{estado.desglose.misiones}</dd></div>
            <div><dt>Gym</dt><dd>{estado.desglose.gym}</dd></div>
            <div><dt>Retos</dt><dd>{estado.desglose.retos}</dd></div>
            <div><dt>Racha</dt><dd><Racha dias={estado.racha} /></dd></div>
          </dl>
          <div className={styles.enlaces}>
            <button className={sistema.enlace} onClick={() => setVerResumen(true)}>Resumen semanal</button>
            <Link to="logros" className={sistema.enlace}>
              Logros{logros && ` ${logros.hechos}/${logros.total}`}
              {logros?.nuevos > 0 && <span className={styles.nuevos}>{logros.nuevos} {logros.nuevos === 1 ? 'nuevo' : 'nuevos'}</span>}
            </Link>
          </div>
        </section>

        {/* ---------- Estadísticas ---------- */}
        <section className={sistema.panel}>
          <Rotulo ayuda={AYUDA_STATS}>Estadísticas</Rotulo>
          <ul className={styles.stats}>
            {estado.stats.map((s) => (
              <li key={s.id} className={styles.stat}>
                <span className={`${sistema.brillo} ${styles.statCorto}`}>{s.corto}</span>
                <span className={styles.statNombre}>{s.nombre}</span>
                <span className={`${sistema.brillo} ${styles.statValor}`}>{s.valor}</span>
                {estado.puntosLibres > 0 && (
                  <button
                    className={styles.mas}
                    onClick={() => subirStat(s.id, estado.puntosLibres)}
                    aria-label={`Subir ${s.nombre}`}
                  >
                    +
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className={styles.puntos}>
            Puntos disponibles: <strong className={sistema.brillo}>{estado.puntosLibres}</strong>
          </p>
        </section>
        </div>

        <div data-columna className={styles.columnaMisiones}>
        {/* ---------- Misión diaria ---------- */}
        <section className={sistema.panel}>
          <Rotulo ayuda={AYUDA_MISIONES}>Misión diaria</Rotulo>
          {misiones.length === 0 ? (
            <>
              <p className={sistema.vacio}>[Aún no tienes misiones diarias.]</p>
              <Link to="misiones" className={`${sistema.boton} ${styles.botonEnlace}`}>Crear misiones</Link>
            </>
          ) : (
            <>
              <p className={styles.llegada}>[Misión diaria: Entrenamiento ha llegado.]</p>
              {estado.multiplicadorHoy > 1 && (
                <p className={styles.bonus}>
                  <Racha dias={estado.racha} grande /> Racha activa · XP ×{estado.multiplicadorHoy.toFixed(1).replace('.', ',')}
                </p>
              )}
              <span className={`${sistema.meta} ${sistema.brillo}`}>Objetivo</span>
              <ul className={styles.misiones}>
                {misiones.map((m) => {
                  const hecha = hechas.has(m.id);
                  const p = parametrosCantidad(m);
                  if (p) {
                    const valor = cantidades?.get(m.id) ?? null;
                    const coma = (n) => String(n).replace('.', ',');
                    const texto = valor == null ? '–' : coma(valor);
                    return (
                      <li key={m.id}>
                        <div className={`${styles.mision} ${hecha ? styles.hecha : ''}`}>
                          <span className={styles.misionNombre}>
                            {m.nombre}
                            {p.ampliacion != null && valor >= p.ampliacion && (
                              <span className={styles.extra}> +{XP_SUENO_EXTRA} XP</span>
                            )}
                          </span>
                          <span className={styles.sueno}>
                            <button className={styles.paso} onClick={() => cambiarCantidad(m, -1)} aria-label={`${coma(p.paso)} ${p.unidad} menos`}>−</button>
                            <span className={styles.misionObjetivo} aria-live="polite">[{texto}/{coma(p.minimo)}{p.unidad}]</span>
                            <button className={styles.paso} onClick={() => cambiarCantidad(m, 1)} aria-label={`${coma(p.paso)} ${p.unidad} más`}>+</button>
                          </span>
                          <span className={`${sistema.casilla} ${hecha ? sistema.casillaMarcada : ''}`} aria-hidden="true">
                            {hecha && '✓'}
                          </span>
                        </div>
                      </li>
                    );
                  }
                  return (
                    <li key={m.id}>
                      <button
                        className={`${styles.mision} ${hecha ? styles.hecha : ''}`}
                        onClick={() => marcarMision(m.id)}
                        aria-pressed={hecha}
                      >
                        <span className={styles.misionNombre}>{m.nombre}</span>
                        {m.objetivo && (
                          <span className={styles.misionObjetivo}>[{hecha ? m.objetivo : 0}/{m.objetivo}]</span>
                        )}
                        <span className={`${sistema.casilla} ${hecha ? sistema.casillaMarcada : ''}`} aria-hidden="true">
                          {hecha && '✓'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {todasHechas ? (
                <p className={`${sistema.brillo} ${styles.completa}`}>[Misión diaria completada]</p>
              ) : (
                <p className={styles.advertencia}>
                  <strong>AVISO:</strong> no completar la misión diaria tendrá una penalización.
                </p>
              )}
              <Link to="misiones" className={sistema.enlace}>Editar misiones</Link>
            </>
          )}
        </section>

        {/* ---------- Misiones semanales ---------- */}
        {semanales.length > 0 && (
          <section className={sistema.panel}>
            <Rotulo ayuda={AYUDA_SEMANALES}>Misión semanal</Rotulo>
            <p className={styles.llegada}>
              {(() => {
                const quedan = differenceInCalendarDays(parseISO(semanaDe(hoy).domingo), parseISO(hoy));
                return quedan === 0 ? '[Último día: hoy acaba la semana.]' : `[Quedan ${quedan + 1} días, hasta el domingo.]`;
              })()}
            </p>
            <ul className={styles.misiones}>
              {semanales.map((m) => {
                const dia = semanaHechas.get(m.id);
                return (
                  <li key={m.id}>
                    <button
                      className={`${styles.mision} ${dia ? styles.hecha : ''}`}
                      onClick={() => alternarSemanal(m.id, hoy)}
                      aria-pressed={!!dia}
                    >
                      <span className={styles.misionNombre}>
                        {m.nombre}
                        {dia && (
                          <span className={styles.cuando}>
                            {' '}· {dia === hoy ? 'hoy' : `el ${format(parseISO(dia), 'EEEE', { locale: es })}`}
                          </span>
                        )}
                      </span>
                      {m.objetivo && <span className={styles.misionObjetivo}>[{m.objetivo}]</span>}
                      <span className={`${sistema.casilla} ${dia ? sistema.casillaMarcada : ''}`} aria-hidden="true">
                        {dia && '✓'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={styles.advertencia}>
              Cada una da <strong>{XP_MISION_SEMANAL} XP</strong>. Si el domingo queda alguna sin hacer, se rompe la racha.
            </p>
          </section>
        )}

        {/* ---------- Retos ---------- */}
        <section className={sistema.panel}>
          <Rotulo ayuda={AYUDA_RETOS}>Retos</Rotulo>
          {pendientes.length === 0 ? (
            <p className={sistema.vacio}>[No tienes retos activos.]</p>
          ) : (
            <ul className={styles.retos}>
              {pendientes.map((r) => (
                <li key={r.id}>
                  <button className={styles.reto} onClick={() => alternarReto(r)}>
                    <span className={`${sistema.placa} ${sistema[`rango-${r.rango}`]}`}>{r.rango.toUpperCase()}</span>
                    <span className={styles.retoNombre}>{r.nombre}</span>
                    <span className={styles.retoXp}>+{xpReto(r.rango)}</span>
                    <span className={sistema.casilla} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.puntos}>Completados: {completados}</p>
          <Link to="retos" className={sistema.enlace}>Gestionar retos</Link>
        </section>
        </div>
      </div>

      {/* ---------- Ventanas emergentes (de una en una) ---------- */}
      {completada && <MisionCompletada {...completada} onCerrar={() => setCompletada(null)} />}
      {!completada && bajada && (
        <VentanaSistema tono="rojo" imagen={sombras} encuadre="50% 18%" rotulo="Aviso" onCerrar={cerrarBajada}>
          <p className={`${sistema.brillo} ${avisos.levelUp}`}>Level down</p>
          <p className={avisos.nivel}>Nivel {bajada.desde} → {bajada.hasta}</p>
          {rangoDeNivel(bajada.hasta) !== rangoDeNivel(bajada.desde) && (
            <p className={avisos.nivel}>Rango {rangoDeNivel(bajada.desde)} → {rangoDeNivel(bajada.hasta)}</p>
          )}
          {Object.keys(bajada.quitados).length > 0 && (
            <p className={avisos.mensaje}>
              Puntos retirados:{' '}
              {STATS.filter((s) => bajada.quitados[s.id])
                .map((s) => `${s.corto} −${bajada.quitados[s.id]}`)
                .join(' · ')}
            </p>
          )}
        </VentanaSistema>
      )}
      {!completada && subida && subida.paso !== 'rango' && (
        <VentanaSistema imagen={sombras} encuadre="50% 18%" rotulo="Aviso" onCerrar={cerrarSubida}>
          <p className={`${sistema.brillo} ${avisos.levelUp}`}>Level up!</p>
          <p className={avisos.nivel}>Nivel {subida.desde} → {subida.hasta}</p>
          <p className={avisos.mensaje}>
            Tienes {(subida.hasta - subida.desde) * PUNTOS_POR_NIVEL} puntos nuevos para repartir entre tus estadísticas.
          </p>
        </VentanaSistema>
      )}
      {!completada && subida?.paso === 'rango' && (
        <VentanaSistema imagen={despertar} encuadre="50% 55%" rotulo="Rango ascendido" onCerrar={cerrarSubida}>
          <p className={avisos.mensaje}>[Has despertado a un nuevo rango.]</p>
          <span className={`${sistema[`rango-${rangoDeNivel(subida.hasta).toLowerCase()}`]} ${avisos.rango}`}>
            {rangoDeNivel(subida.hasta)}
          </span>
          <p className={avisos.nivel}>Cazador de rango {rangoDeNivel(subida.hasta)}</p>
        </VentanaSistema>
      )}
    </>
  );
}
