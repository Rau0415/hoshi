// Estado de la sincronización para los componentes
import { useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.js';
import { leerEstado, suscribir } from './engine.js';

/**
 * { fase, vinculo, pendientes, conflictos, ultimaSync, ultimaCopia }
 * undefined mientras carga; vinculo es undefined si no está vinculado.
 */
export function useSync() {
  const { fase } = useSyncExternalStore(suscribir, leerEstado);
  const datos = useLiveQuery(async () => {
    const [meta, pendientes, conflictos] = await Promise.all([
      db.syncMeta.toArray(),
      db.syncQueue.count(),
      db.syncConflicts.orderBy('fecha').reverse().toArray(),
    ]);
    const m = Object.fromEntries(meta.map((x) => [x.key, x.value]));
    return { vinculo: m.vinculo, ultimaSync: m.ultimaSync, ultimaCopia: m.ultimaCopia, pendientes, conflictos };
  });
  return datos && { fase, ...datos };
}
