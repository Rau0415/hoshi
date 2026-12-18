// Base de datos local (IndexedDB) gestionada con Dexie
import Dexie from 'dexie';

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
