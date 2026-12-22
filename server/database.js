// Base de datos central: SQLite, con el módulo que ya trae Node (no hace falta instalar nada).
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { ARCHIVO_BD, CARPETA_DATOS } from './config.js';

fs.mkdirSync(CARPETA_DATOS, { recursive: true });
export const bd = new DatabaseSync(ARCHIVO_BD);

// WAL: escribe primero en un archivo aparte, así un apagón a medias no estropea la base
bd.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

/** Ejecuta varias escrituras como una sola: o se hacen todas o ninguna. */
export function transaccion(fn) {
  bd.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    bd.exec('COMMIT');
    return r;
  } catch (e) {
    bd.exec('ROLLBACK');
    throw e;
  }
}

// ---------- Esquema versionado ----------
// Para cambiarlo se AÑADE un elemento a la lista, nunca se edita uno anterior.
const MIGRACIONES = [
  `
  -- Pares clave/valor internos del servidor (rev = última revisión asignada, epoca…)
  CREATE TABLE meta (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);

  -- Estado actual de cada registro. rev es un número que siempre crece y lo asigna el
  -- servidor: sirve para pedir "lo que ha cambiado desde…" sin fiarse de los relojes.
  -- borrado = 1 es una "lápida": recuerda que se borró, para que no reaparezca.
  CREATE TABLE registros (
    tabla TEXT NOT NULL,
    sync_id TEXT NOT NULL,
    rev INTEGER NOT NULL,
    borrado INTEGER NOT NULL DEFAULT 0,
    datos TEXT,
    dispositivo TEXT NOT NULL,
    actualizado INTEGER NOT NULL,
    PRIMARY KEY (tabla, sync_id)
  );
  CREATE UNIQUE INDEX registros_rev ON registros (rev);

  -- Versiones anteriores de cada registro, por si hay que recuperar algo
  CREATE TABLE historial (
    id INTEGER PRIMARY KEY,
    tabla TEXT NOT NULL,
    sync_id TEXT NOT NULL,
    rev INTEGER NOT NULL,
    borrado INTEGER NOT NULL,
    datos TEXT,
    dispositivo TEXT NOT NULL,
    actualizado INTEGER NOT NULL
  );
  CREATE INDEX historial_registro ON historial (tabla, sync_id, rev);

  -- Del token solo se guarda su huella (hash): con la base de datos no se puede suplantar a nadie
  CREATE TABLE dispositivos (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    creado INTEGER NOT NULL,
    visto INTEGER,
    revocado INTEGER
  );

  -- Códigos de un solo uso para vincular un dispositivo
  CREATE TABLE codigos (codigo_hash TEXT PRIMARY KEY, caduca INTEGER NOT NULL);
  `,
  `
  -- Cuándo se hizo el cambio en el dispositivo (con el reloj del servidor); actualizado es cuándo
  -- llegó. Si algo se toca en dos sitios, gana lo último que se hizo, no lo último en llegar.
  ALTER TABLE registros ADD COLUMN editado INTEGER;
  UPDATE registros SET editado = actualizado;
  `,
];

export const leerMeta = (clave) => bd.prepare('SELECT valor FROM meta WHERE clave = ?').get(clave)?.valor ?? null;
export const guardarMeta = (clave, valor) =>
  bd.prepare('INSERT INTO meta (clave, valor) VALUES (?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor')
    .run(clave, String(valor));

/** Pone el esquema al día. `antesDeMigrar` hace una copia si ya había datos. */
export function migrar(antesDeMigrar) {
  const actual = bd.prepare('PRAGMA user_version').get().user_version;
  if (actual > MIGRACIONES.length) throw new Error('La base de datos es de una versión más nueva de Hoshi Server.');
  if (actual > 0 && actual < MIGRACIONES.length) antesDeMigrar?.();
  for (let v = actual; v < MIGRACIONES.length; v++) {
    transaccion(() => {
      bd.exec(MIGRACIONES[v]);
      bd.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
  // La época identifica "esta vida" de la base de datos: cambia al restaurar una copia
  if (!leerMeta('epoca')) guardarMeta('epoca', randomUUID());
  if (!leerMeta('rev')) guardarMeta('rev', 0);
}
