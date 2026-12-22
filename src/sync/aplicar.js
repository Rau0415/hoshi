// Aplica a la base de datos local los cambios recibidos del servidor, sin pisar lo que
// este dispositivo tenga pendiente de subir.
//
// Cuando el mismo registro ha cambiado en los dos sitios:
//   - campos distintos → se juntan los dos cambios;
//   - el mismo campo   → se queda el cambio más reciente, aunque se haya subido antes, y la otra
//     versión se guarda en syncConflicts, para poder recuperarla desde Ajustes.
// Las horas se comparan siempre con el reloj del servidor (`desfase`), por si el de algún
// dispositivo va adelantado o atrasado.
import { db } from '../db/db.js';
import { CAMPO_UNICO, TABLAS, ajusteLocal, campoImporta, camposLocales } from './config.js';
import { camposDistintos, elegir, iguales, marcarRemota, unirPendiente } from './queue.js';
import { deserializarFila } from './serialization.js';

const AJUSTES_RECUPERABLES = new Set(['gym.objetivos', 'gym.cabecera', 'economia.presupuesto']);

const buscarLocal = (tabla, syncId) => (tabla === 'settings' ? db.settings.get(syncId) : db[tabla].get({ syncId }));

/** Datos de una fila tal como viajan: sin campos locales y con la misión por su syncId. */
export async function prepararEnvio(tabla, fila) {
  const datos = { ...fila };
  for (const c of camposLocales(tabla)) delete datos[c];
  if (tabla === 'cumplidas') datos.misionId = (await db.misiones.get(fila.misionId))?.syncId ?? null;
  return datos;
}

/** Al revés: convierte los datos recibidos en una fila de esta base de datos (o null si no se puede). */
async function recibir(tabla, r, local) {
  const fila = deserializarFila(r.datos);
  if (tabla === 'settings') return { ...fila, key: r.syncId };
  if (tabla === 'cumplidas') {
    const mision = await db.misiones.get({ syncId: fila.misionId ?? '' });
    if (!mision) return null;
    fila.misionId = mision.id;
  }
  if (tabla === 'animes') fila.portada = local && local.portadaUrl === fila.portadaUrl ? (local.portada ?? null) : null;
  return { ...fila, ...(local && { id: local.id }), syncId: r.syncId };
}

/**
 * Aplica los registros recibidos y mueve el cursor, todo en una sola transacción.
 * desfase: lo que adelanta el reloj del servidor al de este dispositivo (en ms)
 * modo: 'normal' | 'reemplazar' (borra antes lo que hubiera en este dispositivo)
 */
export async function aplicarCambios(registros, { hasta, epoca, dispositivoId, desfase = 0, modo = 'normal' }) {
  const tablas = TABLAS.map((t) => db[t]);
  await db.transaction('rw', [...tablas, db.syncQueue, db.syncMeta, db.syncConflicts], async (tx) => {
    marcarRemota(tx);
    if (modo === 'reemplazar') {
      for (const t of tablas) {
        if (t.name === 'settings') await t.filter((s) => !ajusteLocal(s.key)).delete();
        else await t.clear();
      }
      await db.syncQueue.clear();
      await db.syncConflicts.clear();
    }

    // Por tablas y, dentro de cada una, primero los borrados (dejan libres los campos únicos)
    const orden = [...registros].sort(
      (a, b) => TABLAS.indexOf(a.tabla) - TABLAS.indexOf(b.tabla) || b.borrado - a.borrado || a.rev - b.rev,
    );
    const porVenir = new Set(orden.map((r) => `${r.tabla}|${r.syncId}`));
    const aplazados = new Set();
    for (let i = 0; i < orden.length; i++) {
      const r = orden[i];
      if (!TABLAS.includes(r.tabla)) continue;
      const clave = `${r.tabla}|${r.syncId}`;
      const choque = r.borrado ? null : await buscarChoque(r);
      if (choque) {
        // El que ocupa el sitio también viene en este envío: se espera a que se mueva
        if (porVenir.has(`${r.tabla}|${choque.syncId}`) && !aplazados.has(clave)) {
          aplazados.add(clave);
          orden.push(r);
          continue;
        }
        await resolverChoque(r, choque);
      }
      porVenir.delete(clave);
      await aplicarUno(r, dispositivoId, desfase);
    }

    await db.syncMeta.bulkPut([
      { key: 'cursor', value: hasta },
      { key: 'epoca', value: epoca },
    ]);
  });
}

async function aplicarUno(r, dispositivoId, desfase) {
  const { tabla, syncId } = r;
  const local = await buscarLocal(tabla, syncId);
  const pendiente = await db.syncQueue.get([tabla, syncId]);
  const esMio = r.dispositivo === dispositivoId;
  // ¿Lo que llega se hizo después que lo pendiente de aquí?
  const esMasReciente = !esMio && !!pendiente && r.editado > (pendiente.editado ?? pendiente.creado) + desfase;
  const quitarPendiente = () => db.syncQueue.delete([tabla, syncId]);
  const borrarLocal = () => local && db[tabla].delete(tabla === 'settings' ? syncId : local.id);

  if (r.borrado) {
    if (pendiente && !pendiente.borrado && !pendiente.inicial) {
      // Borrado allí y editado aquí después: se conserva (y vuelve a subirse entero)
      if (!esMasReciente) {
        await db.syncQueue.put({ ...pendiente, campos: null });
        return;
      }
      // Se borró después de editarlo aquí: se borra, pero se guarda la versión de aquí
      if (local) await guardarDescartado({ tabla, syncId, datos: await prepararEnvio(tabla, local) });
    }
    await borrarLocal();
    if (pendiente) await quitarPendiente();
    return;
  }

  const remota = await recibir(tabla, r, local);
  if (!remota) return;

  if (!pendiente) {
    await db[tabla].put(remota);
    return;
  }
  if (pendiente.borrado) {
    // Borrado aquí y cambiado allí después: vuelve
    if (esMasReciente) {
      await db[tabla].put(remota);
      await quitarPendiente();
      return;
    }
    // Si lo último fue borrarlo, sigue borrado, pero se guarda la otra versión
    if (!esMio) await guardarDescartado(r);
    return;
  }
  if (!local) {
    await db[tabla].put(remota);
    await quitarPendiente();
    return;
  }

  const distintos = camposDistintos(tabla, remota, local);
  if (pendiente.inicial) {
    // Al unir un dispositivo nuevo manda lo que ya había en el servidor
    if (tabla !== 'settings' && distintos.some((c) => campoImporta(c, tabla))) {
      await guardarDescartado({ tabla, syncId, datos: await prepararEnvio(tabla, local) });
    }
    await db[tabla].put(remota);
    await quitarPendiente();
    return;
  }

  // Se conserva lo cambiado aquí; lo demás se toma del servidor
  const cambiados = pendiente.campos ? distintos.filter((c) => pendiente.campos.includes(c)) : distintos;
  // Es un choque de verdad si alguien más cambió algo que aquí también se había tocado
  const enChoque = esMio
    ? []
    : cambiados.filter((c) => !pendiente.antes || !iguales(pendiente.antes[c], remota[c]));
  // En lo que choca, gana lo más reciente (sin `antes` no se sabe qué tocó cada uno: gana lo de aquí)
  const ganaRemota = esMasReciente && (!pendiente.campos || !!pendiente.antes);
  const mios = ganaRemota ? cambiados.filter((c) => !enChoque.includes(c)) : cambiados;
  const mezcla = { ...remota };
  for (const c of mios) {
    if (local[c] === undefined) delete mezcla[c];
    else mezcla[c] = local[c];
  }
  if (tabla === 'animes' && mezcla.portadaUrl === local.portadaUrl) mezcla.portada = local.portada ?? null;
  if (enChoque.some((c) => campoImporta(c, tabla))) {
    await guardarDescartado(ganaRemota ? { tabla, syncId, datos: await prepararEnvio(tabla, local) } : r);
  }
  await db[tabla].put(mezcla);
  if (!mios.length) await quitarPendiente();
  // Lo que queda pendiente parte ahora de lo que ha llegado
  else if (pendiente.antes) await db.syncQueue.put({ ...pendiente, campos: mios, antes: elegir(remota, mios) });
}

/** Guarda la versión que no se ha usado, para poder recuperarla. */
function guardarDescartado({ tabla, syncId, datos }) {
  // Marcas internas (avisos ya vistos, listas iniciales…): no hay nada que recuperar
  if (tabla === 'settings' && !AJUSTES_RECUPERABLES.has(syncId)) return undefined;
  return db.syncConflicts.add({ tabla, syncId, datos, fecha: Date.now() });
}

// ---------- Registros distintos que no pueden convivir ----------

/** Otro registro local que ocupa el campo único (mismo anime, mismo número de carta). */
async function buscarChoque(r) {
  const campo = CAMPO_UNICO[r.tabla];
  if (!campo || r.datos[campo] == null) return null;
  const otro = await db[r.tabla].get({ [campo]: r.datos[campo] });
  return otro && otro.syncId !== r.syncId ? otro : null;
}

async function resolverChoque(r, otro) {
  const { tabla, syncId } = r;
  const pendiente = await db.syncQueue.get([tabla, otro.syncId]);

  if (tabla === 'links') {
    // Dos cartas distintas con el mismo número: la de aquí pasa al siguiente número libre
    const ultima = await db.links.orderBy('numero').last();
    await db.links.update(otro.id, { numero: Math.max(ultima.numero, r.datos.numero) + 1 });
    await db.syncQueue.put({
      ...unirPendiente(pendiente, {
        tabla, syncId: otro.syncId, borrado: false, campos: ['numero'], antes: { numero: otro.numero },
      }),
      // Cambiar el número no cuenta como edición del usuario
      ...(pendiente && { editado: pendiente.editado ?? pendiente.creado }),
      ...(pendiente?.inicial && { inicial: true }),
    });
    return;
  }

  // El mismo anime añadido en los dos sitios
  if (!(await buscarLocal(tabla, syncId)) && pendiente) {
    // El de aquí aún no se había subido entero: adopta el identificador del servidor
    await db[tabla].update(otro.id, { syncId });
    await db.syncQueue.delete([tabla, otro.syncId]);
    await db.syncQueue.put({ ...pendiente, syncId });
    return;
  }
  // Son dos fichas ya sincronizadas: se queda la que llega y la otra se guarda por si acaso
  await guardarDescartado({ tabla, syncId: otro.syncId, datos: await prepararEnvio(tabla, otro) });
  await db[tabla].delete(otro.id);
  await db.syncQueue.put(unirPendiente(pendiente, { tabla, syncId: otro.syncId, borrado: true, campos: null }));
}

// ---------- Versiones descartadas ----------

/** Vuelve a poner una versión descartada (cuenta como un cambio normal y se sincroniza). */
export async function recuperarDescartado(id) {
  const c = await db.syncConflicts.get(id);
  if (!c) return;
  const local = await buscarLocal(c.tabla, c.syncId);
  const fila = await recibir(c.tabla, c, local);
  if (fila) {
    const unico = CAMPO_UNICO[c.tabla];
    const otro = unico && (await db[c.tabla].get({ [unico]: fila[unico] }));
    if (otro && otro.syncId !== c.syncId) {
      // Su sitio está ocupado: el anime se recupera sobre la ficha que hay; la carta, con otro número
      if (c.tabla === 'links') fila.numero = (await db.links.orderBy('numero').last()).numero + 1;
      else {
        fila.id = otro.id;
        fila.syncId = otro.syncId;
        fila.portada = otro.portada;
      }
    }
    await db[c.tabla].put(fila);
  }
  await db.syncConflicts.delete(id);
}

export const olvidarDescartado = (id) => db.syncConflicts.delete(id);
