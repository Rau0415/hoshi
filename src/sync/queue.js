// Cola de cambios pendientes de subir.
//
// En vez de tocar cada apartado, nos ponemos "en medio" de Dexie con un middleware: una función
// por la que pasan todas las escrituras. Cada vez que se crea, cambia o borra algo:
//   1. le pone su syncId (identificador global, igual en todos los dispositivos);
//   2. apunta en syncQueue qué registro ha cambiado y en qué campos.
// Todo va en la misma transacción que el cambio: o se guardan las dos cosas o ninguna.
//
// La cola tiene como mucho una fila por registro; al subir se manda su estado del momento.
import Dexie from 'dexie';
import { format, parseISO, startOfWeek } from 'date-fns';
import { TABLAS, ajusteLocal, camposLocales } from './config.js';

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Sin HTTPS (servidor de desarrollo abierto desde el móvil) randomUUID no existe
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * syncId de un registro nuevo. Donde solo puede haber uno (un entreno por día, una misión hecha
 * por día) se saca de sus datos: así, si se crea en dos dispositivos, es el mismo registro.
 */
export function crearSyncId(tabla, fila, mision) {
  if (tabla === 'workouts') return `dia:${fila.date}`;
  if (tabla === 'cumplidas' && mision?.syncId) {
    // Las misiones semanales se hacen una vez por semana, el día que sea
    const cuando = mision.periodo === 'semana'
      ? `semana-${format(startOfWeek(parseISO(fila.fecha), { weekStartsOn: 1 }), 'yyyy-MM-dd')}`
      : fila.fecha;
    return `${mision.syncId}:${cuando}`;
  }
  return uuid();
}

/** ¿Son iguales dos valores guardados? Las imágenes (Blob) se dan siempre por distintas. */
export function iguales(a, b) {
  if (a === b) return true;
  if (a instanceof Blob || b instanceof Blob) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Campos sincronizables que cambian de una versión a otra del registro. */
export function camposDistintos(tabla, antes, despues) {
  const locales = camposLocales(tabla);
  return [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter(
    (c) => !locales.includes(c) && !iguales(antes[c], despues[c]),
  );
}

/** Copia solo unos campos de una fila. */
export const elegir = (fila, campos) => Object.fromEntries(campos.map((c) => [c, fila[c]]));

/**
 * Une un cambio nuevo con lo que ya hubiera en la cola para ese registro. campos: null = entero.
 * `antes` son los valores de esos campos cuando se sincronizaron por última vez: comparándolos con
 * lo que llega del servidor se sabe si en el otro dispositivo también se tocaron.
 */
export function unirPendiente(previo, { tabla, syncId, borrado, campos, antes }) {
  const todos = borrado || !campos || (previo && (previo.borrado || !previo.campos));
  return {
    tabla,
    syncId,
    borrado,
    campos: todos ? null : [...new Set([...(previo?.campos ?? []), ...campos])],
    sello: uuid(), // cambia con cada modificación: así se sabe si se tocó mientras se subía
    creado: previo?.creado ?? Date.now(),
    editado: Date.now(), // la última vez que se tocó: en un choque gana lo más reciente
    // (una fila de la cola sin `antes`, de una versión anterior de Hoshi, se queda como estaba)
    ...(!todos && (!previo || previo.antes) && { antes: { ...antes, ...previo?.antes } }),
  };
}

// Transacciones que escriben cambios recibidos del servidor: esos no vuelven a la cola
const remotas = new WeakSet();
export const marcarRemota = (transaccion) => remotas.add(transaccion.idbtrans);

const syncIdDe = (tabla, fila) => (tabla === 'settings' ? fila.key : fila.syncId);

export const middlewareCola = {
  stack: 'dbcore',
  name: 'colaHoshi',
  create(abajo) {
    return {
      ...abajo,
      // Las transacciones de escritura incluyen también la cola (y misiones, si hace falta su syncId)
      transaction(tablas, modo, opciones) {
        if (modo !== 'readwrite' || !tablas.some((t) => TABLAS.includes(t))) {
          return abajo.transaction(tablas, modo, opciones);
        }
        const extra = ['syncQueue', ...(tablas.includes('cumplidas') ? ['misiones'] : [])];
        return abajo.transaction([...new Set([...tablas, ...extra])], modo, opciones);
      },
      table(nombre) {
        const t = abajo.table(nombre);
        if (!TABLAS.includes(nombre)) return t;
        return { ...t, mutate: (peticion) => escribir(abajo, t, nombre, peticion) };
      },
    };
  },
};

// Aquí se encadena con .then en vez de usar async/await a propósito: las promesas de Dexie
// recuerdan en qué transacción están y las normales no.
function escribir(abajo, t, tabla, peticion) {
  const { trans, type } = peticion;
  // Al actualizar el esquema, los syncId se ponen en db.js
  if (trans.mode === 'versionchange') return t.mutate(peticion);

  return leerAntes(t, peticion).then((antes) =>
    ponerSyncIds(abajo, tabla, peticion, antes).then((valores) =>
      t.mutate(valores ? { ...peticion, values: valores } : peticion).then((resultado) => {
        if (remotas.has(trans)) return resultado;
        const cambios = [];
        const anotar = (syncId, borrado, campos, previos) => {
          if (!syncId || (tabla === 'settings' && ajusteLocal(syncId))) return;
          cambios.push({ tabla, syncId, borrado, campos, antes: previos });
        };
        if (valores) {
          valores.forEach((v, i) => {
            if (resultado.failures?.[i]) return;
            const campos = antes[i] ? camposDistintos(tabla, antes[i], v) : null;
            if (!campos || campos.length) anotar(syncIdDe(tabla, v), false, campos, campos && elegir(antes[i], campos));
          });
        } else {
          antes.forEach((v) => v && anotar(syncIdDe(tabla, v), true, null));
        }
        if (!cambios.length) return resultado;
        const cola = abajo.table('syncQueue');
        return cola.getMany({ trans, keys: cambios.map((c) => [c.tabla, c.syncId]) })
          .then((previos) =>
            cola.mutate({ trans, type: 'put', values: cambios.map((c, i) => unirPendiente(previos[i], c)) }))
          .then(() => resultado);
      })));
}

/** Cómo estaban las filas antes de escribir (undefined si no existían). */
function leerAntes(t, { trans, type, keys, values, range }) {
  if (type === 'delete') return t.getMany({ trans, keys });
  if (type === 'deleteRange') {
    return t
      .query({ trans, values: true, limit: Infinity, query: { index: t.schema.primaryKey, range } })
      .then((r) => r.result);
  }
  const claves = type === 'put' ? values.map((v, i) => keys?.[i] ?? t.schema.primaryKey.extractKey(v)) : [];
  const conClave = claves.filter((k) => k !== undefined);
  if (!conClave.length) return Dexie.Promise.resolve([]);
  return t.getMany({ trans, keys: conClave }).then((filas) => {
    let j = 0;
    return claves.map((k) => (k === undefined ? undefined : filas[j++]));
  });
}

/** Valores a escribir, con syncId en los que no lo tengan (undefined si es un borrado). */
function ponerSyncIds(abajo, tabla, { trans, values }, antes) {
  if (!values || tabla === 'settings') return Dexie.Promise.resolve(values);
  const faltaMision = tabla === 'cumplidas'
    ? abajo.table('misiones').getMany({ trans, keys: values.map((v) => v.misionId) })
    : Dexie.Promise.resolve([]);
  return faltaMision.then((misiones) =>
    values.map((v, i) =>
      v.syncId ? v : { ...v, syncId: antes[i]?.syncId ?? crearSyncId(tabla, v, misiones[i]) }));
}
