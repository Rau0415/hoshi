// Base de datos local (IndexedDB) gestionada con Dexie
import Dexie from 'dexie';
import { crearSyncId, middlewareCola } from '../sync/queue.js';

export const db = new Dexie('hoshi');

// Esquema versionado. Cada string lista los campos indexados de la tabla:
//   ++id  → clave numérica autoincremental
//   &date → índice único (un solo entreno por día)
//   [a+b] → índice compuesto
// Los campos no indexados también se guardan; solo no se pueden usar en búsquedas.
// Nota: IndexedDB no indexa booleanos (tracked, archived, done); esos filtros se harán en JS.
//
// IMPORTANTE: para cambiar el esquema NO se edita esta versión. Se añade
// db.version(2).stores({...}) debajo, y Dexie migra los datos existentes.
db.version(1).stores({
  exercises: '++id, name, tracked, archived, createdAt',
  workouts: '++id, &date, notes, createdAt', // date en formato 'YYYY-MM-DD'
  sets: '++id, workoutId, exerciseId, [workoutId+exerciseId], order, weight, reps, done, createdAt',
  settings: 'key', // pares clave/valor (p. ej. imagen de cabecera)
});

// Versión 2: cada entreno guarda su tipo ('push', 'pull', 'legs', 'upper' o 'lower').
// Solo se listan las tablas que cambian; las demás se conservan tal cual.
// Las tablas exercises y sets ya no se usan, pero se mantienen para no perder datos antiguos.
db.version(2).stores({
  workouts: '++id, &date, type, notes, createdAt',
});

// Versión 3: apartado Anime. Una ficha por serie, enlazada a su entrada de AniList.
// Campos no indexados: titulo, temporada, episodios, progreso, emision, proximo,
// crunchyrollUrl, portadaUrl, portada (Blob), nota, createdAt
db.version(3).stores({
  animes: '++id, &anilistId, estado, updatedAt',
});

// Versión 4: apartado Sistema (inspirado en Solo Leveling).
//   misiones:  plantillas de misión diaria (nombre, objetivo, borradaEn)
//   cumplidas: una fila por misión hecha en un día; [misionId+fecha] evita duplicados
//   retos:     misiones únicas del usuario (nombre, rango, completadoEn)
db.version(4).stores({
  misiones: '++id, createdAt',
  cumplidas: '++id, &[misionId+fecha], fecha, misionId',
  retos: '++id, createdAt',
});

// Versión 5: marcas personales del Gym (mapa del cuerpo).
//   marcas: una fila por marca apuntada (ejercicio, valor, fecha 'YYYY-MM-DD', createdAt)
db.version(5).stores({
  marcas: '++id, ejercicio, fecha',
});

// Versión 6: apartado Links (cartas de Greed Island).
//   links: url, titulo, descripcion, imagen, categoria, dominio, vistaEn
//   numero: número de carta, único y que no se reutiliza
db.version(6).stores({
  links: '++id, &numero, estado, createdAt',
});

// Versión 7: apartado Música (canciones y playlists guardadas por link).
//   canciones: url, titulo, artista, portada, plataforma, escuchadaEn
//   tipo: cancion|playlist · estado: pendiente|escuchada (las playlists no tienen estado)
db.version(7).stores({
  canciones: '++id, tipo, estado, createdAt',
});

// Versión 8: apartado Economía (gastos y suscripciones).
//   gastos: importe (€), categoria, fecha 'YYYY-MM-DD', nota, createdAt
//   suscripciones: nombre, importe (€), periodo (mes|anio), dia (de cobro), mes (solo anuales, 1-12),
//                  desde 'YYYY-MM-DD' (primer cobro que cuenta), createdAt
//   settings: 'economia.presupuesto' (€ al mes)
db.version(8).stores({
  gastos: '++id, fecha, categoria, createdAt',
  suscripciones: '++id, createdAt',
});

// Versión 9: apartado Calendario (Frieren).
//   fechas: tipo (cumple|evento), createdAt
//     cumple: nombre, dia, mes (1-12), anio (o null si no se sabe)
//     evento: titulo, fecha 'YYYY-MM-DD', hora ('HH:MM' o ''), nota
db.version(9).stores({
  fechas: '++id, tipo, fecha, createdAt',
});

// Versión 10: sincronización con Hoshi Server (carpeta src/sync).
//   syncId: identificador global de cada registro, igual en todos los dispositivos
//           (el id numérico sigue siendo el local; settings usa su propia key)
//   syncQueue:     cambios pendientes de subir (una fila por registro)
//   syncMeta:      servidor, token y cursor de este dispositivo
//   syncConflicts: versiones descartadas cuando algo cambió en dos sitios a la vez
db.version(10)
  .stores({
    workouts: '++id, &syncId, &date, type, notes, createdAt',
    marcas: '++id, &syncId, ejercicio, fecha',
    animes: '++id, &syncId, &anilistId, estado, updatedAt',
    misiones: '++id, &syncId, createdAt',
    cumplidas: '++id, &syncId, &[misionId+fecha], fecha, misionId',
    retos: '++id, &syncId, createdAt',
    links: '++id, &syncId, &numero, estado, createdAt',
    canciones: '++id, &syncId, tipo, estado, createdAt',
    gastos: '++id, &syncId, fecha, categoria, createdAt',
    suscripciones: '++id, &syncId, createdAt',
    fechas: '++id, &syncId, tipo, fecha, createdAt',
    syncQueue: '[tabla+syncId], creado',
    syncMeta: 'key',
    syncConflicts: '++id, fecha',
  })
  .upgrade(async (tx) => {
    // Lo que cada dispositivo creó solo la primera vez (agua, sueño, playlists y suscripciones)
    // recibe el mismo syncId en todos, para que al sincronizar no salga repetido
    const fijo = {
      misiones: (m) => (m.tipo === 'sueno' ? 'base:dormir' : m.nombre === 'Beber agua' ? 'base:agua' : null),
      canciones: (c) => (c.tipo === 'playlist' ? `playlist:${c.url}` : null),
      suscripciones: (s) => `suscripcion:${s.nombre.toLowerCase()}`,
    };
    const misiones = new Map();
    // misiones va antes que cumplidas: su syncId forma parte del de cada misión cumplida
    for (const t of ['workouts', 'marcas', 'animes', 'misiones', 'cumplidas', 'retos', 'links', 'canciones', 'gastos', 'suscripciones', 'fechas']) {
      const usados = new Set();
      await tx.table(t).toCollection().modify((fila) => {
        let syncId = fijo[t]?.(fila) ?? crearSyncId(t, fila, misiones.get(fila.misionId));
        if (usados.has(syncId)) syncId = crearSyncId('', fila); // repetido: uno al azar
        usados.add(syncId);
        fila.syncId = syncId;
        if (t === 'misiones') misiones.set(fila.id, { syncId, periodo: fila.periodo });
      });
    }
  });

// Versión 11: apartado Ideas (Gachiakuta).
//   carpetas: nombre, emoji, color
//   ideas: titulo, texto, carpeta (syncId de su carpeta o null), fijada, hecha, updatedAt
db.version(11)
  .stores({
    carpetas: '++id, &syncId, createdAt',
    ideas: '++id, &syncId, carpeta, createdAt',
  })
  .upgrade(async (tx) => {
    // Si otro dispositivo se actualizó antes, sus ideas ya pasaron por aquí sin poder guardarse:
    // se vuelve a descargar todo una vez para no perderlas
    if (await tx.table('syncMeta').get('cursor')) await tx.table('syncMeta').put({ key: 'cursor', value: 0 });
  });

// Apunta en la cola todo lo que cambia (ver src/sync/queue.js)
db.use(middlewareCola);
