// Sincronización en el servidor. La regla que lo mantiene simple: un dispositivo solo puede
// subir cambios si ya ha recibido todo lo anterior. Si no, se le pide que descargue primero;
// así los choques se resuelven siempre en la app, que es quien conoce sus datos.
import { bd, guardarMeta, leerMeta, transaccion } from '../database.js';

const VERSIONES_GUARDADAS = 10; // versiones anteriores que se conservan de cada registro
const MAX_BYTES_PAGINA = 6_000_000;

export const revActual = () => Number(leerMeta('rev'));
export const epoca = () => leerMeta('epoca');

/** Cambios posteriores a `desde`, por páginas (como mucho `limite` registros o ~6 MB). */
export function cambiosDesde(desde, limite) {
  const registros = [];
  let bytes = 0;
  let mas = false;
  const consulta = bd.prepare(
    'SELECT tabla, sync_id, rev, borrado, datos, dispositivo, editado FROM registros WHERE rev > ? ORDER BY rev LIMIT ?'
  );
  for (const f of consulta.all(desde, limite + 1)) {
    if (registros.length >= limite || (registros.length && bytes > MAX_BYTES_PAGINA)) {
      mas = true;
      break;
    }
    bytes += f.datos?.length ?? 0;
    registros.push({
      tabla: f.tabla,
      syncId: f.sync_id,
      rev: f.rev,
      borrado: !!f.borrado,
      datos: f.datos ? JSON.parse(f.datos) : null,
      dispositivo: f.dispositivo,
      editado: f.editado,
    });
  }
  return { registros, mas, hasta: registros.at(-1)?.rev ?? desde, epoca: epoca(), ahora: Date.now() };
}

/**
 * Guarda un lote de cambios. Si el dispositivo no está al día (`desde` es menor que la última
 * revisión) no toca nada y devuelve null. Repetir un lote no duplica nada: cada registro se
 * identifica por su syncId y se guarda su estado completo.
 */
export function guardarLote(dispositivoId, desde, cambios) {
  return transaccion(() => {
    let rev = revActual();
    if (desde !== rev) return null;
    const leer = bd.prepare('SELECT * FROM registros WHERE tabla = ? AND sync_id = ?');
    const archivar = bd.prepare(
      'INSERT INTO historial (tabla, sync_id, rev, borrado, datos, dispositivo, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const podar = bd.prepare(
      `DELETE FROM historial WHERE tabla = ? AND sync_id = ? AND id NOT IN
        (SELECT id FROM historial WHERE tabla = ? AND sync_id = ? ORDER BY rev DESC LIMIT ${VERSIONES_GUARDADAS})`
    );
    const escribir = bd.prepare(
      `INSERT INTO registros (tabla, sync_id, rev, borrado, datos, dispositivo, actualizado, editado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (tabla, sync_id) DO UPDATE SET rev = excluded.rev, borrado = excluded.borrado,
         datos = excluded.datos, dispositivo = excluded.dispositivo, actualizado = excluded.actualizado,
         editado = excluded.editado`
    );
    for (const c of cambios) {
      const datos = c.borrado ? null : JSON.stringify(c.datos);
      const previo = leer.get(c.tabla, c.syncId);
      if (previo) {
        if (!!previo.borrado === c.borrado && previo.datos === datos) continue; // sin novedades
        archivar.run(c.tabla, c.syncId, previo.rev, previo.borrado, previo.datos, previo.dispositivo, previo.actualizado);
        podar.run(c.tabla, c.syncId, c.tabla, c.syncId);
      }
      const ahora = Date.now();
      // Una app sin actualizar no manda `hace`: cuenta como recién hecho
      const editado = Math.max(ahora - (c.hace ?? 0), previo?.editado ?? 0);
      escribir.run(c.tabla, c.syncId, ++rev, c.borrado ? 1 : 0, datos, dispositivoId, ahora, editado);
    }
    guardarMeta('rev', rev);
    return rev;
  });
}
