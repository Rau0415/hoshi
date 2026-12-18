// Suscripciones: cuánto pagas al mes y al año, y cuándo se renueva cada una.
// Sus cobros cuentan solos en los gastos del mes al llegar su día.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  anadirSuscripcion, borrarSuscripcion, cargarSuscripciones, costeMensual,
  formatoEuros, leerImporte, proximoCobro,
} from '../data.js';
import EconomiaHeader from '../components/EconomiaHeader.jsx';
import perfil from '../assets/rimuru-perfil.jpg';
import economia from '../economia.module.css';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import styles from './SuscripcionesPage.module.css';

/** "hoy", "mañana", "en 5 días" */
function cuandoEs(fecha) {
  const dias = differenceInCalendarDays(parseISO(fecha), new Date());
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'mañana';
  return `en ${dias} días`;
}

export default function SuscripcionesPage() {
  const lista = useLiveQuery(cargarSuscripciones);
  const hoy = format(new Date(), 'yyyy-MM-dd');
  const [nombre, setNombre] = useState('');
  const [importe, setImporte] = useState('');
  const [periodo, setPeriodo] = useState('mes');
  const [cobro, setCobro] = useState(hoy);

  const anadir = async (e) => {
    e.preventDefault();
    const n = leerImporte(importe);
    if (!nombre.trim() || !n) return;
    await anadirSuscripcion(nombre, n, periodo, cobro);
    setNombre('');
    setImporte('');
  };

  const borrar = (s) => {
    if (confirm(`¿Borrar la suscripción a ${s.nombre}? Sus cobros dejarán de contar en los gastos.`)) {
      borrarSuscripcion(s.id);
    }
  };

  if (!lista) return <EconomiaHeader />;

  const alMes = lista.reduce((t, s) => t + costeMensual(s), 0);

  return (
    <>
      <EconomiaHeader />
      <div className={economia.pagina}>
        {lista.length > 0 && (
          <section className={`${economia.panel} ${styles.totales}`}>
            <div>
              <p className={styles.etiqueta}>Al mes</p>
              <p className={`${economia.oro} ${styles.cifra}`}>{formatoEuros(alMes)}</p>
            </div>
            <div>
              <p className={styles.etiqueta}>Al año</p>
              <p className={`${economia.oro} ${styles.cifra}`}>{formatoEuros(alMes * 12)}</p>
            </div>
          </section>
        )}

        {lista.length === 0 ? (
          <section className={`${economia.panel} ${economia.vacio}`}>
            <img src={perfil} alt="" />
            <p>Sin suscripciones.<br />Apunta Netflix, Spotify, Crunchyroll, el gimnasio…</p>
          </section>
        ) : (
          <section className={economia.panel}>
            <h2 className={economia.rotulo}>Tus suscripciones</h2>
            <ul className={styles.lista}>
              {lista.map((s) => {
                const proximo = proximoCobro(s);
                return (
                  <li key={s.id}>
                    <button className={styles.suscripcion} onClick={() => borrar(s)}
                      aria-label={`${s.nombre}, ${formatoEuros(s.importe)}, tocar para borrar`}>
                      <LogoServicio nombre={s.nombre} tamano={40} alternativa={
                        <span className={styles.inicial} aria-hidden="true">{s.nombre.charAt(0).toUpperCase()}</span>
                      } />
                      <span className={styles.texto}>
                        <span className={styles.nombre}>{s.nombre}</span>
                        <small>
                          Renueva {cuandoEs(proximo)} · {format(parseISO(proximo), 'd MMM', { locale: es })}
                        </small>
                      </span>
                      <span className={styles.precio}>
                        <span className={economia.oro}>{formatoEuros(s.importe)}</span>
                        <small>{s.periodo === 'anio' ? 'al año' : 'al mes'}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={styles.pista}>Toca una suscripción para borrarla.</p>
          </section>
        )}

        {/* ---------- Nueva suscripción ---------- */}
        <form className={economia.panel} onSubmit={anadir}>
          <h2 className={economia.rotulo}>Nueva suscripción</h2>
          <div className={styles.campos}>
            <input className={economia.campo} placeholder="Nombre (p. ej. Netflix)" value={nombre}
              onChange={(e) => setNombre(e.target.value)} aria-label="Nombre" />
            <input className={economia.campo} inputMode="decimal" placeholder="Importe (€)" value={importe}
              onChange={(e) => setImporte(e.target.value)} aria-label="Importe en euros" />
            <div className={styles.periodo} role="radiogroup" aria-label="Cada cuánto se cobra">
              {[['mes', 'Mensual'], ['anio', 'Anual']].map(([id, texto]) => (
                <button key={id} type="button" role="radio" aria-checked={periodo === id}
                  className={`${styles.opcion} ${periodo === id ? styles.elegida : ''}`} onClick={() => setPeriodo(id)}>
                  {texto}
                </button>
              ))}
            </div>
            <label className={styles.etiquetaCampo} htmlFor="sus-cobro">Próximo cobro</label>
            <input id="sus-cobro" className={economia.campo} type="date" value={cobro}
              onChange={(e) => e.target.value && setCobro(e.target.value)} />
          </div>
          <button className={`${economia.boton} ${styles.anadir}`} disabled={!nombre.trim() || !leerImporte(importe)}>
            Añadir
          </button>
        </form>
      </div>
    </>
  );
}
