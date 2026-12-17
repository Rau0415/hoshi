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
