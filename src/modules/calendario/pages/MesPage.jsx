// Calendario: vista de mes con todas las fechas, el día elegido, las próximas
// fechas con cuenta atrás y la lista de cumpleaños.
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth,
  parseISO, startOfMonth, startOfWeek, subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  borrarFecha, cargarCumples, cargarEntrenos, cargarFechas, cargarProximas, claveHoy, cuentaAtras, DIAS_CUMPLES, TIPOS,
} from '../data.js';
import NuevaFecha from '../components/NuevaFecha.jsx';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import escribiendo from '../assets/frieren-escribiendo.jpg';
import bannerGrupo from '../assets/banner-grupo.jpg'; // la del PC
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import atardecer from '../assets/atardecer.jpg';
import grupo from '../assets/grupo-escaleras.jpg';
import calendario from '../calendario.module.css';
import styles from './MesPage.module.css';
import { useFlechas } from '../../../shared/teclado.js';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const clave = (d) => format(d, 'yyyy-MM-dd');

/** Una fila de fecha (en el día elegido o en las próximas) */
function Fila({ f, conCuenta, onBorrar }) {
  const t = TIPOS[f.tipo];
  const icono = <span className={styles.icono} style={{ '--color': t.color }} aria-hidden="true">{f.emoji ?? t.icono}</span>;
  const contenido = (
    <>
      {/* Pagos: el logo del servicio o, si no tiene (p. ej. Gym), su inicial */}
      {f.tipo === 'renovacion' ? <LogoServicio nombre={f.titulo} tamano={38} conInicial={t.color} />
        : f.tipo === 'estreno' ? <LogoServicio nombre="Crunchyroll" tamano={38} /> : icono}
      <span className={styles.texto}>
        <span className={styles.titulo}>{f.titulo}</span>
        <small>
          {[f.hora, f.detalle || t.nombre].filter(Boolean).join(' · ')}
          {conCuenta && ` · ${format(parseISO(f.fecha), 'd MMM', { locale: es })}`}
        </small>
      </span>
      {conCuenta && <span className={styles.cuenta}>{cuentaAtras(f.fecha)}</span>}
    </>
  );
  return (
    <li>
      {f.borrable && onBorrar ? (
        <button className={styles.fila} onClick={() => onBorrar(f)} aria-label={`${f.titulo}, tocar para borrar`}>
          {contenido}
        </button>
      ) : (
        <div className={styles.fila}>{contenido}</div>
      )}
    </li>
  );
}

/**
 * Bloque plegable (próximos pagos, próximas fechas, cumpleaños). Plegado solo se ve
 * su título y un resumen; se recuerda en el móvil si estaba abierto o cerrado.
 */
function Bloque({ id, titulo, resumen, children }) {
  const claveGuardada = `calendario.plegado.${id}`;
  const [plegado, setPlegado] = useState(() => localStorage.getItem(claveGuardada) === '1');
  const alternar = () => {
    localStorage.setItem(claveGuardada, plegado ? '0' : '1');
    setPlegado(!plegado);
  };
  return (
    <section className={`${calendario.panel} ${plegado ? styles.plegado : ''}`}>
      <button className={styles.cabeceraBloque} onClick={alternar} aria-expanded={!plegado}>
        <span className={calendario.rotulo}>{titulo}</span>
        <span className={styles.resumenBloque}>{plegado && resumen}</span>
        <span className={styles.chevron} aria-hidden="true">›</span>
      </button>
      {!plegado && children}
    </section>
  );
}

export default function MesPage() {
  const [params, setParams] = useSearchParams();
  const hoy = claveHoy();
  const mes = params.get('mes') ?? hoy.slice(0, 7);
  const elegido = params.get('dia') ?? hoy;
  const [anadiendo, setAnadiendo] = useState(false);
  // Dirección del último cambio de mes, para animar la rejilla (deslizar o flechas)
  const [direccion, setDireccion] = useState(0);
  const toque = useRef(null);

  // Rejilla del mes: de lunes a domingo, con los días de los meses vecinos
  const inicioMes = parseISO(`${mes}-01`);
  const dias = eachDayOfInterval({
    start: startOfWeek(inicioMes, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(inicioMes), { weekStartsOn: 1 }),
  });
  const desde = clave(dias[0]);
  const hasta = clave(dias.at(-1));

  const fechas = useLiveQuery(() => cargarFechas(desde, hasta), [desde, hasta]);
  const entrenos = useLiveQuery(() => cargarEntrenos(desde, hasta), [desde, hasta]);
  const proximas = useLiveQuery(() => cargarProximas(12));
  const cumples = useLiveQuery(cargarCumples);

  const ir = (cambios) => setParams({ mes, dia: elegido, ...cambios }, { replace: true });
  const cambiarMes = (delta) => {
    setDireccion(delta);
    const nuevo = (delta > 0 ? addMonths : subMonths)(inicioMes, 1);
    ir({ mes: format(nuevo, 'yyyy-MM'), dia: clave(nuevo) === hoy.slice(0, 7) + '-01' ? hoy : clave(nuevo) });
  };

  useFlechas(cambiarMes);

  // Deslizar el dedo a izquierda o derecha sobre el mes lo cambia
  const alTocar = (e) => {
    const t = e.touches[0];
    toque.current = { x: t.clientX, y: t.clientY };
  };
  const alSoltar = (e) => {
    if (!toque.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - toque.current.x;
    const dy = t.clientY - toque.current.y;
    toque.current = null;
    // Solo si el gesto es claramente horizontal (si no, es scroll de la página)
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) cambiarMes(dx < 0 ? 1 : -1);
  };

  const borrar = (f) => {
    const que = f.tipo === 'cumple' ? `el cumpleaños de ${f.titulo}` : `«${f.titulo}»`;
    if (confirm(`¿Borrar ${que}?`)) borrarFecha(f.idPropio);
  };

  const alGuardar = (fecha) => {
    setAnadiendo(false);
    if (fecha) ir({ mes: fecha.slice(0, 7), dia: fecha });
  };

  const porDia = new Map();
  for (const f of fechas ?? []) {
    if (!porDia.has(f.fecha)) porDia.set(f.fecha, []);
    porDia.get(f.fecha).push(f);
  }
  const delElegido = porDia.get(elegido) ?? [];

  return (
    <>
      <header className={styles.cabecera} data-cabecera>
        <FotoCabecera movil={escribiendo} pc={bannerGrupo} encuadrePC="50% 14%" className={styles.imagen} />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido} data-titulo>
          <p className={styles.subtitulo}>Que el tiempo no se te escape</p>
          <h1 className={styles.tituloApartado}>Calendario</h1>
        </div>
      </header>

      <div className={`${calendario.pagina} ${styles.conLateral}`} data-pagina="dos" data-nivel>
        {/* ---------- Mes ---------- */}
        <section className={`${calendario.panel} ${styles.panelMes}`}>
          <div className={styles.mes}>
            <button className={styles.flecha} onClick={() => cambiarMes(-1)} aria-label="Mes anterior">‹</button>
            <h2 className={styles.nombreMes}>{format(inicioMes, 'MMMM yyyy', { locale: es })}</h2>
            <button className={styles.flecha} onClick={() => cambiarMes(1)} aria-label="Mes siguiente">›</button>
          </div>
          <div
            key={mes}
            className={`${styles.rejilla} ${direccion > 0 ? styles.desdeDerecha : direccion < 0 ? styles.desdeIzquierda : ''}`}
            onTouchStart={alTocar}
            onTouchEnd={alSoltar}
          >
            {DIAS_SEMANA.map((d) => <span key={d} className={styles.diaSemana}>{d}</span>)}
            {dias.map((d) => {
              const k = clave(d);
              const delDia = porDia.get(k) ?? [];
              const tipos = [...new Set(delDia.map((f) => f.tipo))];
              // Arriba a la derecha: la tarta si hay cumpleaños; si no, el emoji del primer evento
              const marca = tipos.includes('cumple') ? '🎂' : delDia.find((f) => f.tipo === 'evento')?.emoji;
              return (
                <button
                  key={k}
                  className={[
                    styles.dia,
                    !isSameMonth(d, inicioMes) && styles.fuera,
                    k === hoy && styles.hoy,
                    k === elegido && styles.elegido,
                  ].filter(Boolean).join(' ')}
                  onClick={() => ir({ dia: k, mes: k.slice(0, 7) })}
                  aria-label={`${format(d, "d 'de' MMMM", { locale: es })}${delDia.length ? `, ${delDia.length} fechas` : ''}${entrenos?.has(k) ? ', entrenado' : ''}`}
                  aria-pressed={k === elegido}
                >
                  <span className={styles.numero}>{d.getDate()}</span>
                  {marca && <span className={styles.tarta} aria-hidden="true">{marca}</span>}
                  <span className={styles.puntos} aria-hidden="true">
                    {tipos.filter((t) => t !== 'cumple' && !(t === 'evento' && marca !== '🎂')).map((t) => (
                      <span key={t} style={{ background: TIPOS[t].color }} />
                    ))}
                  </span>
                  {/* En el PC caben los nombres (en el iPhone, solo los puntos) */}
                  <span className={styles.nombres} aria-hidden="true">
                    {delDia.slice(0, 2).map((f) => (
                      <span key={f.id} style={{ '--color': TIPOS[f.tipo].color }}>{f.titulo}</span>
                    ))}
                    {delDia.length > 2 && <small>+{delDia.length - 2} más</small>}
                  </span>
                  {/* El Gym, de forma sutil: una rayita bajo el número */}
                  {entrenos?.has(k) && <span className={styles.entreno} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <ul className={styles.leyenda} aria-hidden="true">
            {Object.entries(TIPOS).map(([id, t]) => (
              <li key={id}><span style={{ background: t.color }} />{t.nombre}</li>
            ))}
            <li><span className={styles.leyendaGym} />Gym</li>
          </ul>
        </section>

        <div data-columna>
        {/* ---------- Día elegido ---------- */}
        <section className={calendario.panel}>
          <h2 className={calendario.rotulo}>
            {elegido === hoy ? 'Hoy · ' : ''}{format(parseISO(elegido), "EEEE d 'de' MMMM", { locale: es })}
          </h2>
          {delElegido.length > 0 ? (
            <ul className={styles.lista}>
              {delElegido.map((f) => <Fila key={f.id} f={f} onBorrar={borrar} />)}
            </ul>
          ) : (
            <p className={styles.nada}>Nada apuntado este día.</p>
          )}
          {entrenos?.has(elegido) && <p className={styles.nada}>· Entrenaste este día.</p>}
          {!anadiendo && (
            <button className={`${calendario.boton} ${styles.anadir}`} onClick={() => setAnadiendo(true)}>
              + Apuntar en este día
            </button>
          )}
        </section>

        {anadiendo && <NuevaFecha fechaInicial={elegido} onHecho={alGuardar} />}

        {/* ---------- Próximos pagos (suscripciones) ---------- */}
        {proximas?.pagos.length > 0 && (
          <Bloque id="pagos" titulo="Próximos pagos"
            resumen={`${proximas.pagos[0].titulo} ${cuentaAtras(proximas.pagos[0].fecha).toLowerCase()}`}>
            <ul className={styles.lista}>
              {proximas.pagos.map((f) => <Fila key={f.id} f={f} conCuenta />)}
            </ul>
          </Bloque>
        )}

        {/* ---------- Próximas fechas (estrenos, cumpleaños y eventos) ---------- */}
        <Bloque id="fechas" titulo="Próximas fechas"
          resumen={proximas?.fechas[0] ? `${proximas.fechas[0].titulo} ${cuentaAtras(proximas.fechas[0].fecha).toLowerCase()}` : 'Nada'}>
          {proximas?.fechas.length ? (
            <ul className={styles.lista}>
              {proximas.fechas.map((f) => <Fila key={f.id} f={f} conCuenta />)}
            </ul>
          ) : (
            <div className={calendario.vacio}>
              <img src={atardecer} alt="" style={{ objectPosition: '50% 75%' }} />
              <p>No hay nada a la vista.<br />Un buen momento para mirar el atardecer.</p>
            </div>
          )}
        </Bloque>

        {/* ---------- Cumpleaños (solo los de los próximos 30 días) ---------- */}
        <Bloque id="cumples" titulo="Cumpleaños"
          resumen={cumples?.[0] ? `${cumples[0].nombre} ${cuentaAtras(cumples[0].proximo).toLowerCase()}` : 'Ninguno cerca'}>
          {cumples?.length ? (
            <ul className={styles.lista}>
              {cumples.map((c) => (
                <li key={c.id}>
                  <button className={styles.fila}
                    onClick={() => borrar({ tipo: 'cumple', titulo: c.nombre, idPropio: c.id })}
                    aria-label={`${c.nombre}, tocar para borrar`}>
                    <span className={styles.icono} style={{ '--color': TIPOS.cumple.color }} aria-hidden="true">🎂</span>
                    <span className={styles.texto}>
                      <span className={styles.titulo}>{c.nombre}</span>
                      <small>
                        {format(parseISO(c.proximo), "d 'de' MMMM", { locale: es })}
                        {c.edad > 0 && ` · cumple ${c.edad}`}
                      </small>
                    </span>
                    <span className={styles.cuenta}>{cuentaAtras(c.proximo)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className={calendario.vacio}>
              <img src={grupo} alt="" style={{ objectPosition: '70% 40%' }} />
              <p>Ningún cumpleaños en los próximos {DIAS_CUMPLES} días.<br />Los demás los ves tocando su día en el mes.</p>
            </div>
          )}
          {cumples?.length > 0 && <p className={styles.pista}>Toca un evento o cumpleaños para borrarlo.</p>}
        </Bloque>
        </div>
      </div>
    </>
  );
}
