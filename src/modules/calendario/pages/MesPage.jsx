// Calendario: vista de mes con todas las fechas, el día elegido, las próximas
// fechas con cuenta atrás y la lista de cumpleaños.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth,
  parseISO, startOfMonth, startOfWeek, subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  borrarFecha, cargarCumples, cargarEntrenos, cargarFechas, cargarProximas, claveHoy, cuentaAtras, TIPOS,
} from '../data.js';
import NuevaFecha from '../components/NuevaFecha.jsx';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import escribiendo from '../assets/frieren-escribiendo.jpg';
import atardecer from '../assets/atardecer.jpg';
import grupo from '../assets/grupo-escaleras.jpg';
import calendario from '../calendario.module.css';
import styles from './MesPage.module.css';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const clave = (d) => format(d, 'yyyy-MM-dd');

/** Una fila de fecha (en el día elegido o en las próximas) */
function Fila({ f, conCuenta, onBorrar }) {
  const t = TIPOS[f.tipo];
  const icono = <span className={styles.icono} style={{ '--color': t.color }} aria-hidden="true">{t.icono}</span>;
  const contenido = (
    <>
      {f.tipo === 'renovacion' ? <LogoServicio nombre={f.titulo} tamano={38} alternativa={icono} />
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

export default function MesPage() {
  const [params, setParams] = useSearchParams();
  const hoy = claveHoy();
  const mes = params.get('mes') ?? hoy.slice(0, 7);
  const elegido = params.get('dia') ?? hoy;
  const [anadiendo, setAnadiendo] = useState(false);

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
    const nuevo = (delta > 0 ? addMonths : subMonths)(inicioMes, 1);
    ir({ mes: format(nuevo, 'yyyy-MM'), dia: clave(nuevo) === hoy.slice(0, 7) + '-01' ? hoy : clave(nuevo) });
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
      <header className={styles.cabecera}>
        <img className={styles.imagen} src={escribiendo} alt="" />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido}>
          <p className={styles.subtitulo}>Que el tiempo no se te escape</p>
          <h1 className={styles.tituloApartado}>Calendario</h1>
        </div>
      </header>

      <div className={calendario.pagina}>
        {/* ---------- Mes ---------- */}
        <section className={calendario.panel}>
          <div className={styles.mes}>
            <button className={styles.flecha} onClick={() => cambiarMes(-1)} aria-label="Mes anterior">‹</button>
            <h2 className={styles.nombreMes}>{format(inicioMes, 'MMMM yyyy', { locale: es })}</h2>
            <button className={styles.flecha} onClick={() => cambiarMes(1)} aria-label="Mes siguiente">›</button>
          </div>
          <div className={styles.rejilla}>
            {DIAS_SEMANA.map((d) => <span key={d} className={styles.diaSemana}>{d}</span>)}
            {dias.map((d) => {
              const k = clave(d);
              const delDia = porDia.get(k) ?? [];
              const tipos = [...new Set(delDia.map((f) => f.tipo))];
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
                  {tipos.includes('cumple') && <span className={styles.tarta} aria-hidden="true">🎂</span>}
                  <span className={styles.puntos} aria-hidden="true">
                    {tipos.filter((t) => t !== 'cumple').map((t) => (
                      <span key={t} style={{ background: TIPOS[t].color }} />
                    ))}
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

        {/* ---------- Próximas fechas ---------- */}
        <section className={calendario.panel}>
          <h2 className={calendario.rotulo}>Próximas fechas</h2>
          {proximas?.length ? (
            <ul className={styles.lista}>
              {proximas.map((f) => <Fila key={f.id} f={f} conCuenta />)}
            </ul>
          ) : (
            <div className={calendario.vacio}>
              <img src={atardecer} alt="" style={{ objectPosition: '50% 75%' }} />
              <p>No hay nada a la vista.<br />Un buen momento para mirar el atardecer.</p>
            </div>
          )}
        </section>

        {/* ---------- Cumpleaños ---------- */}
        <section className={calendario.panel}>
          <h2 className={calendario.rotulo}>Cumpleaños</h2>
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
              <p>Aún no has apuntado cumpleaños.<br />Toca un día y «Apuntar en este día».</p>
            </div>
          )}
          {cumples?.length > 0 && <p className={styles.pista}>Toca un evento o cumpleaños para borrarlo.</p>}
        </section>
      </div>
    </>
  );
}
