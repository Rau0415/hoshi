// Pantalla principal de Gym: calendario mensual, contadores y accesos rápidos
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format,
  isSameMonth, isToday, parse, startOfMonth, startOfWeek, subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { calcularRacha, cargarDiasEntrenados, claveDia, claveHoy, nombreTipo } from '../data.js';
import GymHeader from '../components/GymHeader.jsx';
import ui from '../../../shared/ui.module.css';
import gym from '../gym.module.css';
import styles from './CalendarPage.module.css';
import { useFlechas } from '../../../shared/teclado.js';

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const SEMANA = { weekStartsOn: 1 }; // la semana empieza en lunes

export default function CalendarPage() {
  const navigate = useNavigate();

  // El mes visible se guarda en la URL (?mes=2026-12) para conservarlo al volver de un día
  const [params, setParams] = useSearchParams();
  const mesParam = params.get('mes');
  const mes = mesParam ? startOfMonth(parse(mesParam, 'yyyy-MM', new Date())) : startOfMonth(new Date());
  const cambiarMes = (nuevo) => setParams({ mes: format(nuevo, 'yyyy-MM') }, { replace: true });

  useFlechas((n) => cambiarMes(addMonths(mes, n)));

  // Días con entreno (fecha → tipo); se actualiza solo cuando cambian los datos
  const dias = useLiveQuery(cargarDiasEntrenados, [], new Map());

  const celdas = eachDayOfInterval({
    start: startOfWeek(startOfMonth(mes), SEMANA),
    end: endOfWeek(endOfMonth(mes), SEMANA),
  });

  const prefijoMes = format(mes, 'yyyy-MM');
  const diasEsteMes = [...dias.keys()].filter((d) => d.startsWith(prefijoMes)).length;
  const racha = calcularRacha(dias.keys());
  const nombreMes = format(mes, 'LLLL yyyy', { locale: es });

  return (
    <>
    <GymHeader />
    <section className={`${ui.page} ${styles.pagina}`} data-pagina>
      {/* Contadores como viñetas de papel, ligeramente giradas */}
      <div className={styles.stats}>
        <div className={`${gym.papel} ${styles.stat}`}>
          <span className={styles.statNum}>{diasEsteMes}</span>
          <span className={styles.statTexto}>
            {diasEsteMes === 1 ? 'día entrenado' : 'días entrenados'} en {format(mes, 'LLLL', { locale: es })}
          </span>
        </div>
        <div className={`${gym.papel} ${styles.stat}`}>
          <span className={styles.statNum}>{racha}</span>
          <span className={styles.statTexto}>{racha === 1 ? 'semana' : 'semanas'} de racha</span>
        </div>
      </div>

      <button className={`${gym.accion} ${styles.hoy}`} onClick={() => navigate(`/gym/dia/${claveHoy()}`)}>
        Entreno de hoy
      </button>

      <div className={`${gym.panel} ${styles.calendario}`}>
        <div className={styles.navMes}>
          <button className={`${ui.button} ${ui.ghost}`} onClick={() => cambiarMes(subMonths(mes, 1))} aria-label="Mes anterior">
            ‹
          </button>
          <h2 className={styles.nombreMes}>{nombreMes}</h2>
          <button className={`${ui.button} ${ui.ghost}`} onClick={() => cambiarMes(addMonths(mes, 1))} aria-label="Mes siguiente">
            ›
          </button>
        </div>

        <div className={styles.grid}>
          {DIAS_SEMANA.map((d) => (
            <span key={d} className={styles.diaSemana}>{d}</span>
          ))}
          {celdas.map((dia) => {
            const clave = claveDia(dia);
            const tipo = nombreTipo(dias.get(clave)); // '' si no se entrenó
            const clases = [
              styles.dia,
              !isSameMonth(dia, mes) && styles.fuera,
              tipo && styles.entrenado,
              isToday(dia) && styles.hoyMarca,
            ].filter(Boolean).join(' ');
            return (
              <button
                key={clave}
                className={clases}
                onClick={() => navigate(`/gym/dia/${clave}`)}
                aria-label={format(dia, "d 'de' MMMM", { locale: es }) + (tipo ? `, ${tipo}` : '')}
              >
                <span>{format(dia, 'd')}</span>
                {tipo && <span className={styles.tipo}>{tipo}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <button className={`${gym.secundario} ${styles.progreso}`} onClick={() => navigate('/gym/progreso')}>
        Ver progreso
      </button>
    </section>
    </>
  );
}
