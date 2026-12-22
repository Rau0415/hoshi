// Puntito junto a la fecha de Inicio que dice cómo va la sincronización.
// Solo sale si el dispositivo está vinculado con Hoshi Server.
import { useSync } from '../../sync/useSync.js';
import styles from './IndicadorSync.module.css';

export default function IndicadorSync() {
  const sync = useSync();
  if (!sync?.vinculo) return null;
  const { fase, pendientes, conflictos, vinculo } = sync;

  let tono = 'bien';
  let texto = 'Sincronizado';
  if (vinculo.sinDecidir || conflictos.length || ['no_autorizado', 'version', 'error'].includes(fase)) {
    tono = 'atencion';
    texto = 'Sincronización: hay algo que revisar en Ajustes';
  } else if (fase === 'sincronizando') {
    tono = 'activo';
    texto = 'Sincronizando';
  } else if (pendientes) {
    tono = 'pendiente';
    texto = `${pendientes} ${pendientes === 1 ? 'cambio pendiente' : 'cambios pendientes'} de sincronizar`;
  } else if (fase === 'desconectado') {
    // Con el PC apagado es lo normal: no se marca como un fallo
    tono = 'apagado';
    texto = 'El PC no está disponible';
  }
  return <span className={`${styles.punto} ${styles[tono]}`} role="img" aria-label={texto} title={texto} />;
}
