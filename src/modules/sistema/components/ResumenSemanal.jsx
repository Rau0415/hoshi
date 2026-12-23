// Ventana del resumen semanal: XP ganada, los siete días y la comparación con la semana
// anterior. Sale sola los domingos (AvisoResumen) y se abre desde el Sistema.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { claveHoy, semanaDe } from '../data.js';
import { cargarResumenSemana, haySemana, moverSemana } from '../resumen.js';
import { formatoEuros } from '../../economia/data.js';
import VentanaSistema from './VentanaSistema.jsx';
import sistema from '../sistema.module.css';
import styles from './ResumenSemanal.module.css';

const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;

// En todas, más es mejor. El gasto va aparte: se compara, pero no se juzga
const FILAS = [
  { id: 'entrenos', nombre: 'Entrenos' },
  { id: 'misiones', nombre: 'Misiones hechas' },
  { id: 'racha', nombre: 'Racha', texto: dias },
  { id: 'episodios', nombre: 'Episodios vistos' },
];

/** "Del 14 al 20 de diciembre" o "Del 28 de diciembre al 3 de enero". */
function textoSemana(lunes, domingo) {
  const [a, b] = [parseISO(lunes), parseISO(domingo)];
  const mismoMes = a.getMonth() === b.getMonth();
  return `Del ${format(a, mismoMes ? 'd' : "d 'de' MMMM", { locale: es })} al ${format(b, "d 'de' MMMM", { locale: es })}`;
}

function frase({ actual, anterior, enCurso }, filas) {
  if (!haySemana(actual)) return enCurso ? 'La semana acaba de empezar.' : 'Sin actividad esa semana.';
  if (!haySemana(anterior)) return 'No hay datos de la semana anterior para comparar.';
  const comparadas = [...filas.map((f) => f.id), 'xp'];
  const mejor = comparadas.filter((id) => actual[id] > anterior[id]).length;
  if (!mejor) return enCurso ? 'Aún hay tiempo para superar la semana anterior.' : 'La próxima semana puedes superarla.';
  return `Mejoras en ${mejor} de ${comparadas.length} respecto a la semana anterior.`;
}

export default function ResumenSemanal({ inicial, onCerrar }) {
  const [lunes, setLunes] = useState(inicial);
  const r = useLiveQuery(() => cargarResumenSemana(lunes), [lunes]);
  if (!r) return null;

  const { actual, anterior } = r;
  const filas = FILAS.filter((f) => actual[f.id] != null);
  const ultima = lunes >= semanaDe(claveHoy()).lunes;
  const hoy = claveHoy();

  return (
    <VentanaSistema rotulo="Resumen semanal" onCerrar={onCerrar}>
      <div className={styles.semana}>
        <button className={styles.flecha} onClick={() => setLunes(moverSemana(r.lunes, -1))} aria-label="Semana anterior">‹</button>
        <p aria-live="polite">
          {textoSemana(r.lunes, r.domingo)}
          {r.enCurso && <small>En curso</small>}
        </p>
        <button className={styles.flecha} onClick={() => setLunes(moverSemana(r.lunes, 1))} disabled={ultima} aria-label="Semana siguiente">›</button>
      </div>

      <p className={`${sistema.brillo} ${styles.xp}`}>{actual.xp > 0 ? '+' : ''}{actual.xp} XP</p>
      <p className={styles.xpAntes}>Semana anterior: {anterior.xp} XP</p>

      {/* Los siete días: relleno si se completaron las misiones, raya roja si hubo entreno */}
      <ol className={styles.dias}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((letra, i) => {
          const d = addDays(parseISO(r.lunes), i);
          const fecha = format(d, 'yyyy-MM-dd');
          const completo = actual.completos.has(fecha);
          const entreno = actual.entrenados.has(fecha);
          const texto = [completo && 'misiones completas', entreno && 'entreno'].filter(Boolean).join(' y ') || 'sin completar';
          return (
            <li key={letra} className={fecha > hoy ? styles.futuro : ''}>
              <span aria-hidden="true">{letra}</span>
              <span className={`${styles.casilla} ${completo ? styles.completo : ''}`} aria-hidden="true">
                {completo && (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3"
                    strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                )}
              </span>
              <span className={entreno ? styles.entreno : styles.sinEntreno} aria-hidden="true" />
              <span className={styles.oculto}>
                {format(d, 'EEEE', { locale: es })}: {fecha > hoy ? 'por llegar' : texto}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={styles.leyenda} aria-hidden="true">
        <span><i className={styles.muestraDia} />Misiones completas</span>
        <span><i className={styles.entreno} />Entreno</span>
      </p>

      <table className={styles.tabla}>
        <thead>
          <tr>
            <td />
            <th scope="col">Esta</th>
            <th scope="col">Anterior</th>
          </tr>
        </thead>
        <tbody>
          {filas.map(({ id, nombre, texto = String }) => (
            <tr key={id}>
              <th scope="row">{nombre}</th>
              <td className={actual[id] > anterior[id] ? styles.mejor : ''}>{texto(actual[id])}</td>
              <td>{texto(anterior[id] ?? 0)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Gasto</th>
            <td>{formatoEuros(actual.gasto)}</td>
            <td>{formatoEuros(anterior.gasto)}</td>
          </tr>
        </tbody>
      </table>

      <p className={styles.frase}>{frase(r, filas)}</p>
      {r.enCurso && <p className={styles.nota}>Se compara con los mismos días de la semana anterior.</p>}
    </VentanaSistema>
  );
}
