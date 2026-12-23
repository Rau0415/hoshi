// Qué se sincroniza y qué no

// Versión del protocolo: tiene que coincidir con la de server/config.js
export const PROTOCOLO = 1;

// Tablas sincronizadas, en el orden en que se aplican (misiones antes que cumplidas,
// porque cada fila de cumplidas apunta a su misión). exercises y sets ya no se usan.
export const TABLAS = [
  'settings', 'workouts', 'marcas', 'animes', 'misiones', 'cumplidas', 'retos',
  'links', 'canciones', 'gastos', 'suscripciones', 'fechas', 'carpetas', 'ideas',
];

// Tablas internas: no se sincronizan ni entran en la copia de seguridad (una guarda el token)
export const TABLAS_INTERNAS = ['syncQueue', 'syncMeta', 'syncConflicts'];

// Ajustes propios de cada dispositivo
const AJUSTES_LOCALES = new Set(['anime.ultimaActualizacion']);
export const ajusteLocal = (clave) => AJUSTES_LOCALES.has(clave);

// Campos que no viajan: el id local de cada dispositivo y las portadas de anime
// (cada dispositivo se las descarga de AniList con portadaUrl)
const CAMPOS_LOCALES = { animes: ['id', 'syncId', 'portada'] };
export const camposLocales = (tabla) => CAMPOS_LOCALES[tabla] ?? ['id', 'syncId'];

// Campos únicos además del syncId: si dos dispositivos crean el "mismo" registro, se nota aquí
export const CAMPO_UNICO = { animes: 'anilistId', links: 'numero' };

// Datos automáticos: si solo difieren en esto, no se considera un choque que haya que enseñar
const SIN_IMPORTANCIA = new Set([
  'createdAt', 'updatedAt', 'desde', 'proximo', 'emision', 'episodios', 'portadaUrl', 'crunchyrollUrl', 'temporada', 'vistos',
]);
// (en cumplidas, la fecha solo puede variar en las semanales: hecha el martes o el miércoles, da igual)
export const campoImporta = (campo, tabla) =>
  !SIN_IMPORTANCIA.has(campo) && !(tabla === 'cumplidas' && campo === 'fecha');
