// Gastos del mes: cuánto llevas, presupuesto, apuntar un gasto, reparto por
// categoría, comparación con meses anteriores y lista de movimientos.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addMonths, format, parseISO, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  anadirGasto, borrarGasto, cargarMes, CATEGORIAS, categoria, claveMes,
  formatoEuros, guardarPresupuesto, leerImporte,
} from '../data.js';
import mascara from '../assets/rimuru-mascara.jpg';
import guy from '../assets/guy-pagar.jpg';
import economia from '../economia.module.css';
import styles from './GastosPage.module.css';
import LogoServicio from '../../../shared/LogoServicio.jsx';
import { useFlechas } from '../../../shared/teclado.js';

export default function GastosPage() {
  const [params, setParams] = useSearchParams();
  const mesActual = claveMes(new Date());
  const mes = params.get('mes') ?? mesActual;
  const datos = useLiveQuery(() => cargarMes(mes), [mes]);

  // Formulario de gasto nuevo
  const hoy = format(new Date(), 'yyyy-MM-dd');
  const [importe, setImporte] = useState('');
  const [cat, setCat] = useState('comida');
  const [nota, setNota] = useState('');
  const [fecha, setFecha] = useState(hoy);
  // Presupuesto: null = sin editar; texto = editando
  const [editandoPresupuesto, setEditandoPresupuesto] = useState(null);

  const cambiarMes = (delta) => {
    const nuevo = claveMes((delta > 0 ? addMonths : subMonths)(parseISO(`${mes}-01`), 1));
    setParams(nuevo === mesActual ? {} : { mes: nuevo }, { replace: true });
    // Al cambiar de mes, el gasto nuevo se apunta en ese mes (hoy o su último día)
    setFecha(nuevo === mesActual ? hoy : format(new Date(Number(nuevo.slice(0, 4)), Number(nuevo.slice(5)), 0), 'yyyy-MM-dd'));
  };

  useFlechas((n) => (n < 0 || mes < mesActual) && cambiarMes(n));

  const apuntar = async (e) => {
    e.preventDefault();
    const n = leerImporte(importe);
    if (!n) return;
    await anadirGasto(n, cat, fecha, nota);
    setImporte('');
    setNota('');
  };

  const guardarLimite = async (e) => {
    e.preventDefault();
    const n = editandoPresupuesto.trim() === '' ? null : leerImporte(editandoPresupuesto);
    await guardarPresupuesto(n);
    setEditandoPresupuesto(null);
  };

  const borrar = (g) => {
    if (g.suscripcion) return; // los cobros de suscripciones se gestionan en su pestaña
    if (confirm(`¿Borrar ${formatoEuros(g.importe)} de ${categoria(g.categoria).nombre}?`)) borrarGasto(g.id);
  };

  if (!datos) return null;

  const { movimientos, total, reparto, historial, presupuesto } = datos;
  const nombreMes = format(parseISO(`${mes}-01`), 'MMMM yyyy', { locale: es });
  const porcentaje = presupuesto ? Math.min(100, (total / presupuesto) * 100) : 0;
  const pasado = presupuesto && total > presupuesto;
  const maxHistorial = Math.max(...historial.map((h) => h.total), 1);

  // Movimientos agrupados por día
  const porDia = [];
  for (const g of movimientos) {
    const ultimo = porDia.at(-1);
    if (ultimo?.fecha === g.fecha) ultimo.lista.push(g);
    else porDia.push({ fecha: g.fecha, lista: [g] });
  }

  return (
    <>
      <div className={`${economia.pagina} ${styles.conLateral}`} data-pagina="dos" data-nivel>
        <div data-columna>
        {/* ---------- Mes y total ---------- */}
        <section className={economia.panel}>
          <div className={styles.mes}>
            <button className={styles.flecha} onClick={() => cambiarMes(-1)} aria-label="Mes anterior">‹</button>
            <h2 className={styles.nombreMes}>{nombreMes}</h2>
            <button className={styles.flecha} onClick={() => cambiarMes(1)} disabled={mes >= mesActual} aria-label="Mes siguiente">›</button>
          </div>

          <p className={styles.llevas}>{mes === mesActual ? 'Llevas' : 'Gastaste'}</p>
          <p className={`${economia.oro} ${styles.total}`}>{formatoEuros(total)}</p>

          {editandoPresupuesto !== null ? (
            <form className={styles.presupuestoForm} onSubmit={guardarLimite}>
              <input
                className={economia.campo}
                inputMode="decimal"
                placeholder="Presupuesto al mes (€)"
                value={editandoPresupuesto}
                onChange={(e) => setEditandoPresupuesto(e.target.value)}
                autoFocus
                aria-label="Presupuesto al mes en euros"
              />
              <button className={economia.boton}>Guardar</button>
            </form>
          ) : presupuesto ? (
            <>
              <div className={`${styles.barra} ${pasado ? styles.barraPasada : ''}`} role="progressbar"
                aria-valuenow={Math.round(porcentaje)} aria-valuemin={0} aria-valuemax={100} aria-label="Presupuesto gastado">
                <div className={styles.relleno} style={{ width: `${porcentaje}%` }} />
              </div>
              <button className={styles.presupuesto} onClick={() => setEditandoPresupuesto(String(presupuesto).replace('.', ','))}>
                {pasado
                  ? <>Te has pasado <strong>{formatoEuros(total - presupuesto)}</strong> de {formatoEuros(presupuesto)}</>
                  : <>Te quedan <strong>{formatoEuros(presupuesto - total)}</strong> de {formatoEuros(presupuesto)}</>}
                <span className={styles.editar}> · cambiar</span>
              </button>
            </>
          ) : (
            <button className={`${economia.secundario} ${styles.ponerPresupuesto}`} onClick={() => setEditandoPresupuesto('')}>
              Poner presupuesto mensual
            </button>
          )}
        </section>

        {/* Te has pasado: Guy Crimson pasa la factura */}
        {pasado && (
          <section className={styles.factura}>
            <img src={guy} alt="" />
            <p>Presupuesto superado.<br /><strong>Toca pagarlo.</strong></p>
          </section>
        )}

        {/* ---------- Apuntar gasto ---------- */}
        <form className={economia.panel} onSubmit={apuntar}>
          <h2 className={economia.rotulo}>Apuntar gasto</h2>
          <input
            className={`${economia.campo} ${styles.importe}`}
            inputMode="decimal"
            placeholder="0,00 €"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            aria-label="Importe en euros"
          />
          <div className={styles.categorias} role="radiogroup" aria-label="Categoría">
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={cat === c.id}
                className={`${styles.categoria} ${cat === c.id ? styles.elegida : ''}`}
                style={{ '--color': c.color }}
                onClick={() => setCat(c.id)}
              >
                <span aria-hidden="true">{c.icono}</span>
                {c.nombre}
              </button>
            ))}
          </div>
          <div className={styles.fila}>
            <input
              className={economia.campo}
              placeholder="Nota (opcional)"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              aria-label="Nota"
            />
            <input
              className={`${economia.campo} ${styles.fecha}`}
              type="date"
              value={fecha}
              max={hoy}
              onChange={(e) => e.target.value && setFecha(e.target.value)}
              aria-label="Fecha"
            />
          </div>
          <button className={`${economia.boton} ${styles.apuntar}`} disabled={!leerImporte(importe)}>
            Apuntar
          </button>
        </form>

        </div>

        {movimientos.length === 0 ? (
          <section className={`${economia.panel} ${economia.vacio} ${styles.sinGastos}`}>
            <img src={mascara} alt="" />
            <p>Sin gastos en {nombreMes}.<br />La tesorería de Tempest está tranquila.</p>
          </section>
        ) : (
          <>
            <div data-columna className={styles.graficas}>
            {/* ---------- Por categoría ---------- */}
            <section className={economia.panel}>
              <h2 className={economia.rotulo}>Por categoría</h2>
              <ul className={styles.reparto}>
                {reparto.map((c) => (
                  <li key={c.id}>
                    <span className={styles.repartoNombre}><span aria-hidden="true">{c.icono}</span> {c.nombre}</span>
                    <span className={economia.oro}>{formatoEuros(c.importe)}</span>
                    <span className={styles.repartoBarra}>
                      <span style={{ width: `${(c.importe / total) * 100}%`, background: c.color }} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* ---------- Comparación con meses anteriores ---------- */}
            <section className={`${economia.panel} ${styles.meses}`}>
              <h2 className={economia.rotulo}>Últimos meses</h2>
              <ol className={styles.historial}>
                {historial.map((h) => (
                  <li key={h.mes} className={h.mes === mes ? styles.esteMes : ''}>
                    <span className={styles.historialValor}>{Math.round(h.total)}€</span>
                    <span className={styles.columna} style={{ height: `${(h.total / maxHistorial) * 100}%` }} />
                    <span className={styles.historialMes}>{format(parseISO(`${h.mes}-01`), 'MMM', { locale: es })}</span>
                  </li>
                ))}
              </ol>
            </section>

            </div>

            {/* ---------- Movimientos ---------- */}
            <section className={economia.panel} data-entera>
              <h2 className={economia.rotulo}>Movimientos</h2>
              <div className={styles.dias}>
              {porDia.map((d) => (
                <div key={d.fecha} className={styles.dia}>
                  <h3 className={styles.diaFecha}>{format(parseISO(d.fecha), "EEEE d", { locale: es })}</h3>
                  <ul>
                    {d.lista.map((g) => {
                      const c = categoria(g.categoria);
                      return (
                        <li key={g.id}>
                          <button className={styles.movimiento} onClick={() => borrar(g)} disabled={g.suscripcion}
                            aria-label={`${c.nombre} ${formatoEuros(g.importe)}${g.suscripcion ? '' : ', tocar para borrar'}`}>
                            {/* Los cobros de suscripciones llevan el logo del servicio (o su inicial) */}
                            {g.suscripcion
                              ? <LogoServicio nombre={g.nota} tamano={36} conInicial={c.color} />
                              : <span className={styles.icono} style={{ '--color': c.color }} aria-hidden="true">{c.icono}</span>}
                            <span className={styles.texto}>
                              <span>{g.nota || c.nombre}</span>
                              {g.nota && <small>{c.nombre}</small>}
                            </span>
                            <span className={economia.oro}>{formatoEuros(g.importe)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              </div>
              <p className={styles.pista}>Toca un gasto para borrarlo.</p>
            </section>
          </>
        )}
      </div>
    </>
  );
}
