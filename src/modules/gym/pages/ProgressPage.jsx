// Progreso: cuántas veces se ha hecho cada tipo de entreno, en el mes y en total
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { cargarDiasEntrenados, contarPorTipo } from '../data.js';
import { cargarEjercicios } from '../marcas.js';
import BackButton from '../../../shared/BackButton.jsx';
import MapaCuerpo from '../components/MapaCuerpo.jsx';
import ui from '../../../shared/ui.module.css';
import gym from '../gym.module.css';
import styles from './ProgressPage.module.css';
import useDeslizarPestanas from '../../../shared/useDeslizarPestanas.js';

// Si el usuario prefiere menos movimiento, la gráfica aparece sin animar
const sinAnimacion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ProgressPage() {
  const [periodo, setPeriodo] = useState('mes'); // 'mes' | 'total'
  // Deslizar a los lados cambia entre "Este mes" y "Total"
  useDeslizarPestanas(['mes', 'total'], periodo, setPeriodo);
  const dias = useLiveQuery(cargarDiasEntrenados);
  const ejercicios = useLiveQuery(cargarEjercicios);

  const hoy = new Date();
  const nombreMes = format(hoy, 'LLLL', { locale: es });
  const delMes = dias ? contarPorTipo(dias, format(hoy, 'yyyy-MM')) : [];
  const total = dias ? contarPorTipo(dias) : [];
  const datos = periodo === 'mes' ? delMes : total;
  const sumaPeriodo = datos.reduce((s, t) => s + t.veces, 0);

  // El tipo menos hecho en total (solo si ya hay algún entreno)
  const descuidado = total.length && total.some((t) => t.veces > 0)
    ? total.reduce((min, t) => (t.veces < min.veces ? t : min))
    : null;

  return (
    <section className={`${ui.page} ${styles.pagina}`} data-pagina>
      <header className={ui.header}>
        <BackButton fallback="/gym" />
        <h1 className={`${ui.title} ${gym.tinta} ${styles.titulo}`}>Progreso</h1>
      </header>

      {/* Mapa del cuerpo: rango de cada músculo según la marca de su ejercicio clave */}
      <h2 className={`${gym.cartela} ${styles.primeraCartela}`}>Cuerpo</h2>
      <div className={gym.panel}>
        {ejercicios && <MapaCuerpo ejercicios={ejercicios} />}
      </div>

      <h2 className={gym.cartela}>Entrenos</h2>
      {/* Selector de periodo */}
      <div className={styles.periodo} role="tablist" aria-label="Periodo">
        {[
          { id: 'mes', texto: `Este mes (${nombreMes})` },
          { id: 'total', texto: 'Total' },
        ].map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={periodo === p.id}
            className={`${styles.opcion} ${periodo === p.id ? styles.activa : ''}`}
            onClick={() => setPeriodo(p.id)}
          >
            {p.texto}
          </button>
        ))}
      </div>

      <h2 className={gym.cartela}>Reparto</h2>
      <div className={`${gym.panel} ${styles.grafica}`}>
        {dias && sumaPeriodo === 0 ? (
          <p className={ui.empty}>
            {periodo === 'mes' ? 'Aún no hay entrenos este mes.' : 'Aún no hay entrenos registrados.'}
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={230}>
            {/* Barras horizontales: una por tipo */}
            <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }}>
              {/* La barra más larga ocupa todo el ancho */}
              <XAxis type="number" hide allowDecimals={false} domain={[0, 'dataMax']} />
              <YAxis
                type="category"
                dataKey="nombre"
                width={70}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--paper)', fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: 1 }}
              />
              <Bar
                dataKey="veces"
                fill="var(--crimson)"
                stroke="var(--ink)"
                strokeWidth={2}
                barSize={26}
                isAnimationActive={!sinAnimacion}
              >
                <LabelList
                  dataKey="veces"
                  position="right"
                  fill="var(--paper)"
                  style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <h2 className={gym.cartela}>Recuento</h2>
      <table className={`${gym.papel} ${styles.tabla}`}>
        <thead>
          <tr>
            <th>Tipo</th>
            <th>Mes</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {total.map((t, i) => (
            <tr key={t.id}>
              <td>
                <span className={styles.tipoNombre}>{t.nombre}</span>{' '}
                <span className={styles.tipoDetalle}>{t.detalle}</span>
              </td>
              <td>{delMes[i].veces}</td>
              <td>{t.veces}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {descuidado && (
        <p className={styles.aviso}>
          El que menos has hecho: <strong>{descuidado.nombre}</strong> ({descuidado.veces})
        </p>
      )}
    </section>
  );
}
